import type { FavoriteArgs, LibraryItem } from '/@/shared/types/domain-types';

import { persist } from 'zustand/middleware';
import { createWithEqualityFn } from 'zustand/traditional';

/**
 * Favorite changes the server did not take yet. While the server is unreachable
 * this queue is the truth: the favorite buttons read it before the query data and
 * favorite-sync.ts replays it once the server answers again.
 *
 * It is persisted in localStorage through zustand instead of the main process on
 * purpose: the replay needs the renderer api controller and the auth store, so a
 * main process queue would only add an IPC round trip and a preload surface for a
 * handful of ids and booleans.
 */
export type PendingFavorite = {
    favorite: boolean;
    id: string;
    itemType: LibraryItem;
    serverId: string;
    updatedAt: number;
};

export type PendingFavoritesSlice = {
    actions: {
        /** Drops the entry, but only while it still asks for the same state. */
        clear: (key: string, favorite: boolean) => void;
        enqueue: (entries: PendingFavorite[]) => void;
    };
    pending: Record<string, PendingFavorite>;
};

export const favoriteKey = (serverId: string, itemType: LibraryItem, id: string) =>
    `${serverId}|${itemType}|${id}`;

export const pendingFavoriteKey = (entry: Pick<PendingFavorite, 'id' | 'itemType' | 'serverId'>) =>
    favoriteKey(entry.serverId, entry.itemType, entry.id);

/**
 * Keys of changes whose request is on its way, with the state that was sent. The
 * replay skips them, so a click never ends up as a second request for the same
 * state.
 */
const inFlight = new Map<string, boolean>();

export const usePendingFavoritesStore = createWithEqualityFn<PendingFavoritesSlice>()(
    persist(
        (set) => ({
            actions: {
                clear: (key, favorite) => {
                    set((state) => {
                        const entry = state.pending[key];

                        if (!entry || entry.favorite !== favorite) {
                            return state;
                        }

                        const pending = { ...state.pending };
                        delete pending[key];

                        return { pending };
                    });
                },
                enqueue: (entries) => {
                    set((state) => {
                        const pending = { ...state.pending };

                        for (const entry of entries) {
                            pending[pendingFavoriteKey(entry)] = entry;
                        }

                        return { pending };
                    });
                },
            },
            pending: {},
        }),
        {
            name: 'store_pending_favorites',
            version: 1,
        },
    ),
);

/** A favorite click lands here first, before any request leaves the app. */
export const enqueueFavoriteChange = (args: FavoriteArgs, favorite: boolean) => {
    const entries = args.query.id.map<PendingFavorite>((id) => ({
        favorite,
        id,
        itemType: args.query.type,
        serverId: args.apiClientProps.serverId,
        updatedAt: Date.now(),
    }));

    for (const entry of entries) {
        inFlight.set(pendingFavoriteKey(entry), favorite);
    }

    usePendingFavoritesStore.getState().actions.enqueue(entries);
};

/** The server accepted the change, or rejected it for good. */
export const clearFavoriteChange = (args: FavoriteArgs, favorite: boolean) => {
    for (const id of args.query.id) {
        const key = favoriteKey(args.apiClientProps.serverId, args.query.type, id);

        if (inFlight.get(key) === favorite) {
            inFlight.delete(key);
        }

        usePendingFavoritesStore.getState().actions.clear(key, favorite);
    }
};

/**
 * The change stays queued, only the request slot is freed for the replay. A newer
 * click with the opposite state keeps its slot, so it is not sent twice.
 */
export const releaseFavoriteChange = (args: FavoriteArgs, favorite: boolean) => {
    for (const id of args.query.id) {
        const key = favoriteKey(args.apiClientProps.serverId, args.query.type, id);

        if (inFlight.get(key) === favorite) {
            inFlight.delete(key);
        }
    }
};

export const isFavoriteChangeInFlight = (key: string) => inFlight.has(key);

export const getPendingFavorites = (): PendingFavorite[] => {
    return Object.values(usePendingFavoritesStore.getState().pending);
};
