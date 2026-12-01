import { isAxiosError } from 'axios';

import i18n from '/@/i18n/i18n';
import { api } from '/@/renderer/api';
import { queryKeys } from '/@/renderer/api/query-keys';
import { eventEmitter } from '/@/renderer/events/event-emitter';
import {
    isForcedOffline,
    isServerUnreachable,
    markServerReachable,
    markServerUnreachable,
} from '/@/renderer/features/offline/offline-cooldown';
import {
    getPendingFavorites,
    isFavoriteChangeInFlight,
    PendingFavorite,
    pendingFavoriteKey,
    releaseFavoriteChange,
    usePendingFavoritesStore,
} from '/@/renderer/features/shared/favorites/favorite-overrides';
import { queryClient } from '/@/renderer/lib/react-query';
import { getServerById, useAuthStore } from '/@/renderer/store';
import { logger } from '/@/renderer/utils/logger';
import { toast } from '/@/shared/components/toast/toast';
import { FavoriteArgs, LibraryItem } from '/@/shared/types/domain-types';

const QUEUED_TOAST_THROTTLE_MS = 5 * 1000;
const RETRY_BASE_MS = 5 * 1000;
const RETRY_MAX_MS = 5 * 60 * 1000;

let queuedToastAt = 0;
let retryAttempt = 0;
let retryTimer: null | ReturnType<typeof setTimeout> = null;
let syncing = false;

/** The change is already in the queue, so the request is skipped for now. */
export class FavoriteDeferredError extends Error {
    constructor() {
        super('Favorite change deferred until the server answers');

        this.name = 'FavoriteDeferredError';
    }
}

export const isFavoriteDeferredError = (error: unknown): boolean => {
    return error instanceof FavoriteDeferredError;
};

const isNetworkError = (error: unknown): boolean => {
    if (isAxiosError(error)) {
        const status = error.response?.status;

        return (
            error.code === 'ERR_NETWORK' ||
            error.code === 'ECONNABORTED' ||
            error.code === 'ETIMEDOUT' ||
            status === 502 ||
            status === 503 ||
            status === 504
        );
    }

    const message = error instanceof Error ? error.message.toLowerCase() : '';

    return message.includes('network') || message.includes('timeout');
};

/** No point in asking a server that just refused to answer. */
export const shouldDeferFavoriteRequest = (): boolean => {
    if (isForcedOffline() || isServerUnreachable()) {
        return true;
    }

    return typeof navigator !== 'undefined' && navigator.onLine === false;
};

/** One toast per burst, the button itself already shows the new state. */
export const notifyFavoriteQueued = () => {
    const now = Date.now();

    if (now - queuedToastAt < QUEUED_TOAST_THROTTLE_MS) {
        return;
    }

    queuedToastAt = now;

    toast.info({
        message: i18n.t('favorites.savedOffline') as string,
        title: i18n.t('favorites.title') as string,
    });
};

const scheduleRetry = () => {
    if (retryTimer) {
        return;
    }

    const delay = Math.min(RETRY_BASE_MS * 2 ** retryAttempt, RETRY_MAX_MS);
    retryAttempt += 1;

    retryTimer = setTimeout(() => {
        retryTimer = null;
        void syncPendingFavorites();
    }, delay);
};

/**
 * Keeps a favorite change that the server could not take and retries it later.
 * Returns false for a real rejection, which the mutation handles as it did before.
 */
export const handleFavoriteFailure = (
    error: unknown,
    args: FavoriteArgs,
    favorite: boolean,
): boolean => {
    if (!isFavoriteDeferredError(error) && !isNetworkError(error)) {
        return false;
    }

    markServerUnreachable();
    releaseFavoriteChange(args, favorite);
    notifyFavoriteQueued();

    logger.warn('Favorite change queued until the server answers', {
        count: args.query.id.length,
        error: error instanceof Error ? error.message : String(error),
        favorite,
        itemType: args.query.type,
        serverId: args.apiClientProps.serverId,
    });

    scheduleRetry();

    return true;
};

/**
 * Retrying a change that is already queued is pointless, it only delays the
 * feedback. Everything else keeps the retry policy of the query client.
 */
export const favoriteMutationRetry = (failureCount: number, error: unknown): boolean => {
    if (isFavoriteDeferredError(error)) {
        return false;
    }

    const retry = queryClient.getDefaultOptions().mutations?.retry;

    if (typeof retry === 'function') {
        return (retry as (failureCount: number, error: unknown) => boolean)(failureCount, error);
    }

    return typeof retry === 'number' ? failureCount < retry : Boolean(retry);
};

const sendFavorite = (entry: PendingFavorite) => {
    const args: FavoriteArgs = {
        apiClientProps: { serverId: entry.serverId },
        query: { id: [entry.id], type: entry.itemType },
    };

    return entry.favorite
        ? api.controller.createFavorite(args)
        : api.controller.deleteFavorite(args);
};

const refreshFavoriteViews = (entry: PendingFavorite) => {
    if (
        entry.itemType !== LibraryItem.SONG &&
        entry.itemType !== LibraryItem.PLAYLIST_SONG &&
        entry.itemType !== LibraryItem.QUEUE_SONG
    ) {
        return;
    }

    void queryClient.invalidateQueries({
        queryKey: queryKeys.albumArtists.favoriteSongs(entry.serverId),
    });
};

/**
 * A queue that survived a restart keeps moving even when the server did not come
 * back yet: the first attempt runs after the base delay, then with backoff.
 */
export const resumePendingFavorites = () => {
    if (getPendingFavorites().length === 0) {
        return;
    }

    scheduleRetry();
};

/**
 * Replays the queued favorite changes in the order they were made. A failure stops
 * the round and keeps the entry, the retry timer picks it up again with backoff.
 * Returns the number of changes the server took.
 */
export const syncPendingFavorites = async (): Promise<number> => {
    if (syncing) {
        return 0;
    }

    const entries = getPendingFavorites().sort((a, b) => a.updatedAt - b.updatedAt);

    if (entries.length === 0) {
        return 0;
    }

    // The offline switch means "do not talk to the server", so the queue waits.
    if (isForcedOffline()) {
        scheduleRetry();

        return 0;
    }

    if (!useAuthStore.getState().currentServer) {
        return 0;
    }

    syncing = true;
    let synced = 0;

    try {
        for (const entry of entries) {
            const key = pendingFavoriteKey(entry);

            if (isFavoriteChangeInFlight(key)) {
                continue;
            }

            if (!getServerById(entry.serverId)) {
                logger.warn('Dropping queued favorite of an unknown server', {
                    itemType: entry.itemType,
                    serverId: entry.serverId,
                });

                usePendingFavoritesStore.getState().actions.clear(key, entry.favorite);
                continue;
            }

            const current = usePendingFavoritesStore.getState().pending[key];

            // A click while the round was running replaced the entry, that state wins.
            if (
                !current ||
                current.favorite !== entry.favorite ||
                current.updatedAt !== entry.updatedAt
            ) {
                continue;
            }

            try {
                await sendFavorite(entry);
            } catch (error) {
                markServerUnreachable();

                logger.warn('Favorite sync failed, keeping the change queued', {
                    error: error instanceof Error ? error.message : String(error),
                    favorite: entry.favorite,
                    itemType: entry.itemType,
                    serverId: entry.serverId,
                });

                scheduleRetry();

                return synced;
            }

            markServerReachable();
            retryAttempt = 0;

            usePendingFavoritesStore.getState().actions.clear(key, entry.favorite);

            eventEmitter.emit('USER_FAVORITE', {
                favorite: entry.favorite,
                id: [entry.id],
                itemType: entry.itemType,
                serverId: entry.serverId,
            });

            refreshFavoriteViews(entry);

            synced += 1;
        }
    } finally {
        syncing = false;
    }

    if (synced > 0) {
        toast.success({
            message: i18n.t('favorites.synced', { count: synced }) as string,
            title: i18n.t('favorites.title') as string,
        });
    }

    // Clicks made while the round was running are queued for the next one.
    if (getPendingFavorites().length > 0) {
        scheduleRetry();
    }

    return synced;
};
