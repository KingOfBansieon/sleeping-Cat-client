import { queryOptions } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { api } from '/@/renderer/api';
import { queryKeys } from '/@/renderer/api/query-keys';
import {
    isServerUnreachable,
    markServerReachable,
    markServerUnreachable,
} from '/@/renderer/features/offline/offline-cooldown';
import {
    cachedPlaylist,
    cachedPlaylists,
    cachedPlaylistSongs,
    useOfflinePlaylistStore,
} from '/@/renderer/features/offline/offline-playlists';
import { QueryHookArgs } from '/@/renderer/lib/react-query';
import {
    ListCountQuery,
    PlaylistDetailQuery,
    PlaylistListQuery,
    PlaylistSongListQuery,
} from '/@/shared/types/domain-types';

/**
 * Runs a playlist query against the server and falls back to the cached
 * playlists when the server is gone (or offline mode is forced), so the
 * playlists pages keep working without a server. Successful responses are
 * written into the cache. While the server is known to be unreachable the
 * cache answers first, because a request would otherwise hang until the
 * socket gives up.
 */
const withPlaylistOfflineFallback = async <T>(
    fetcher: () => Promise<T>,
    fallback: (error: unknown) => T,
    onSuccess?: (result: T) => void,
): Promise<T> => {
    if (isServerUnreachable()) {
        return fallback(null);
    }

    try {
        const result = await fetcher();
        markServerReachable();
        onSuccess?.(result);

        return result;
    } catch (error) {
        // An axios error without a response means the server itself is gone.
        if (isAxiosError(error) && !error.response) {
            markServerUnreachable();

            return fallback(error);
        }

        throw error;
    }
};

export const playlistsQueries = {
    detail: (args: QueryHookArgs<PlaylistDetailQuery>) => {
        const serverId = args.serverId || '';

        return queryOptions({
            queryFn: ({ signal }) => {
                return withPlaylistOfflineFallback(
                    () =>
                        api.controller.getPlaylistDetail({
                            apiClientProps: { serverId, signal },
                            query: args.query,
                        }),
                    (error) => {
                        const cached = cachedPlaylist(serverId, args.query.id);

                        if (!cached) {
                            throw error ?? new Error('Playlist not cached');
                        }

                        return cached;
                    },
                    (result) =>
                        useOfflinePlaylistStore
                            .getState()
                            .actions.savePlaylistDetail(serverId, result),
                );
            },
            queryKey: queryKeys.playlists.detail(serverId, args.query.id, args.query),
            ...args.options,
        });
    },
    list: (args: QueryHookArgs<PlaylistListQuery>) => {
        const serverId = args.serverId || '';

        return queryOptions({
            gcTime: 1000 * 60 * 60,
            queryFn: ({ signal }) => {
                return withPlaylistOfflineFallback(
                    () =>
                        api.controller.getPlaylistList({
                            apiClientProps: { serverId, signal },
                            query: args.query,
                        }),
                    () => {
                        const items = cachedPlaylists(serverId);

                        return { items, startIndex: 0, totalRecordCount: items.length };
                    },
                    (result) =>
                        useOfflinePlaylistStore
                            .getState()
                            .actions.savePlaylistList(serverId, result.items),
                );
            },
            queryKey: queryKeys.playlists.list(serverId, args.query),
            ...args.options,
        });
    },
    listCount: (args: QueryHookArgs<ListCountQuery<PlaylistListQuery>>) => {
        const serverId = args.serverId || '';

        return queryOptions({
            gcTime: 1000 * 60 * 60,
            queryFn: ({ signal }) => {
                return withPlaylistOfflineFallback(
                    () =>
                        api.controller.getPlaylistListCount({
                            apiClientProps: { serverId, signal },
                            query: args.query,
                        }),
                    () => cachedPlaylists(serverId).length,
                );
            },
            queryKey: queryKeys.playlists.count(
                serverId,
                Object.keys(args.query).length === 0 ? undefined : args.query,
            ),
            staleTime: 1000 * 60 * 60,
            ...args.options,
        });
    },
    songList: (args: QueryHookArgs<PlaylistSongListQuery>) => {
        const serverId = args.serverId || '';

        return queryOptions({
            queryFn: ({ signal }) => {
                return withPlaylistOfflineFallback(
                    () =>
                        api.controller.getPlaylistSongList({
                            apiClientProps: { serverId, signal },
                            query: args.query,
                        }),
                    (error) => {
                        const items = cachedPlaylistSongs(serverId, args.query.id);

                        if (items.length === 0 && error) {
                            throw error;
                        }

                        return { items, startIndex: 0, totalRecordCount: items.length };
                    },
                    (result) =>
                        useOfflinePlaylistStore
                            .getState()
                            .actions.savePlaylistSongs(serverId, args.query.id, result.items),
                );
            },
            queryKey: queryKeys.playlists.songList(serverId, args.query.id),
            ...args.options,
        });
    },
};
