import type { QueryClient } from '@tanstack/react-query';

import { useEffect } from 'react';

import { eventEmitter } from '/@/renderer/events/event-emitter';
import {
    getPendingFavorites,
    pendingFavoriteKey,
    usePendingFavoritesStore,
} from '/@/renderer/features/shared/favorites/favorite-overrides';
import {
    resumePendingFavorites,
    syncPendingFavorites,
} from '/@/renderer/features/shared/favorites/favorite-sync';
import { queryClient as appQueryClient } from '/@/renderer/lib/react-query';

const CACHE_SYNC_DELAY_MS = 100;
const MAX_DEPTH = 6;
const MAX_VISITS = 20000;

type OverrideLookup = {
    byId: Map<string, boolean>;
    byServerAndId: Map<string, boolean>;
    changed: boolean;
    visited: number;
};

const isPlainObject = (value: object) => {
    const prototype = Object.getPrototypeOf(value);

    return prototype === null || prototype === Object.prototype;
};

/**
 * Rewrites userFavorite wherever a cached item shows up: detail responses, list
 * pages, the item list loaders and their Maps. Idempotent, so a second pass over
 * already patched data finds nothing to do and stops the cache events.
 */
const patchValue = (
    value: unknown,
    lookup: OverrideLookup,
    serverId: string | undefined,
    depth: number,
): unknown => {
    if (!value || typeof value !== 'object') {
        return value;
    }

    if (depth > MAX_DEPTH || lookup.visited >= MAX_VISITS) {
        return value;
    }

    lookup.visited += 1;

    if (Array.isArray(value)) {
        let next: null | unknown[] = null;

        value.forEach((item, index) => {
            const patched = patchValue(item, lookup, serverId, depth + 1);

            if (patched !== item) {
                next = next ?? value.slice();
                next[index] = patched;
            }
        });

        return next ?? value;
    }

    if (value instanceof Map) {
        let next: Map<unknown, unknown> | null = null;

        value.forEach((item, key) => {
            const patched = patchValue(item, lookup, serverId, depth + 1);

            if (patched !== item) {
                next = next ?? new Map(value);
                next.set(key, patched);
            }
        });

        return next ?? value;
    }

    if (!isPlainObject(value)) {
        return value;
    }

    const item = value as Record<string, unknown>;
    const itemServerId = typeof item._serverId === 'string' ? item._serverId : serverId;
    const itemId = typeof item.id === 'string' ? item.id : undefined;

    let next: null | Record<string, unknown> = null;

    if (itemId && 'userFavorite' in item) {
        const favorite =
            (itemServerId ? lookup.byServerAndId.get(`${itemServerId}|${itemId}`) : undefined) ??
            lookup.byId.get(itemId);

        if (favorite !== undefined && item.userFavorite !== favorite) {
            next = { ...item, userFavorite: favorite };
            lookup.changed = true;
        }
    }

    for (const key of Object.keys(item)) {
        const child = item[key];

        if (!child || typeof child !== 'object') {
            continue;
        }

        const patched = patchValue(child, lookup, itemServerId, depth + 1);

        if (patched !== child) {
            next = next ?? { ...item };
            next[key] = patched;
        }
    }

    return next ?? item;
};

/** Puts the queued favorite states over the cached data. Returns patched queries. */
export const patchFavoriteQueries = (queryClient: QueryClient): number => {
    const entries = getPendingFavorites();

    if (entries.length === 0) {
        return 0;
    }

    const lookup: OverrideLookup = {
        byId: new Map(),
        byServerAndId: new Map(),
        changed: false,
        visited: 0,
    };

    for (const entry of entries) {
        lookup.byServerAndId.set(`${entry.serverId}|${entry.id}`, entry.favorite);
        lookup.byId.set(entry.id, entry.favorite);
    }

    let patched = 0;

    for (const query of queryClient.getQueryCache().getAll()) {
        if (query.state.data === undefined || query.state.status !== 'success') {
            continue;
        }

        const state: OverrideLookup = { ...lookup, changed: false, visited: 0 };
        const next = patchValue(query.state.data, state, undefined, 0);

        if (!state.changed) {
            continue;
        }

        queryClient.setQueryData(query.queryKey, next);
        patched += 1;
    }

    return patched;
};

let lastEmittedSignature = '';

/**
 * Tells the lists and the player about the queued states, so a favorite that was
 * set offline is also shown when the row is not part of a cached query.
 */
export const emitPendingFavorites = () => {
    const entries = getPendingFavorites();
    const signature = entries
        .map((entry) => `${pendingFavoriteKey(entry)}${entry.favorite ? '+' : '-'}`)
        .join(',');

    if (signature === lastEmittedSignature) {
        return;
    }

    lastEmittedSignature = signature;

    for (const entry of entries) {
        eventEmitter.emit('USER_FAVORITE', {
            favorite: entry.favorite,
            id: [entry.id],
            itemType: entry.itemType,
            serverId: entry.serverId,
        });
    }
};

/**
 * Keeps the queued favorite states over the query cache, including data that
 * arrives after a restart while the server is still gone.
 */
export const useFavoriteOverlay = () => {
    useEffect(() => {
        let timer: null | ReturnType<typeof setTimeout> = null;

        const flush = () => {
            timer = null;
            patchFavoriteQueries(appQueryClient);
        };

        const scheduleFlush = () => {
            if (timer) {
                return;
            }

            timer = setTimeout(flush, CACHE_SYNC_DELAY_MS);
        };

        const applyNow = () => {
            if (timer) {
                clearTimeout(timer);
                timer = null;
            }

            emitPendingFavorites();
            patchFavoriteQueries(appQueryClient);
        };

        applyNow();

        // A queue from the last run keeps moving, and the network coming back is
        // the cheapest hint that the server might answer again.
        resumePendingFavorites();

        const handleOnline = () => {
            void syncPendingFavorites();
        };

        window.addEventListener('online', handleOnline);

        const unsubscribeStore = usePendingFavoritesStore.subscribe(applyNow);
        const unsubscribeCache = appQueryClient.getQueryCache().subscribe((event) => {
            if (event.type !== 'added' && event.type !== 'updated') {
                return;
            }

            if (getPendingFavorites().length === 0) {
                return;
            }

            scheduleFlush();
        });

        return () => {
            if (timer) {
                clearTimeout(timer);
            }

            window.removeEventListener('online', handleOnline);
            unsubscribeStore();
            unsubscribeCache();
        };
    }, []);
};
