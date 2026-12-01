import type { QueryFunctionContext } from '@tanstack/react-query';

import { isAxiosError } from 'axios';

import {
    isServerUnreachable,
    markServerReachable,
    markServerUnreachable,
} from '/@/renderer/features/offline/offline-cooldown';
import {
    offlineAlbumArtistDetail,
    offlineAlbumDetail,
    offlineAlbumsForArtist,
} from '/@/renderer/features/offline/offline-songs';

type QueryWithFn<TResult> = {
    queryFn?: (context: QueryFunctionContext) => Promise<TResult>;
};

/** An error without an HTTP answer means the server itself is gone. */
const markUnreachable = (error: unknown) => {
    if (isAxiosError(error) && !error.response) {
        markServerUnreachable();
    }
};

/**
 * Runs the server query and falls back to the offline index when it fails, so
 * the album and artist pages render their downloaded content without a server.
 * While the server is known to be gone the index answers first, because a
 * request would otherwise keep the page in its suspense fallback.
 */
export const withOfflineFallback = <TResult, TOptions extends object>(
    options: TOptions,
    fallback: () => null | TResult,
): TOptions => {
    const query = {
        ...options,
        queryFn: async (context: QueryFunctionContext) => {
            if (isServerUnreachable()) {
                const offline = fallback();

                if (offline !== null) {
                    return offline;
                }
            }

            const run = (options as QueryWithFn<TResult>).queryFn;

            try {
                if (!run) {
                    throw new Error('Missing queryFn');
                }

                const result = await run(context);
                markServerReachable();

                return result;
            } catch (error) {
                markUnreachable(error);

                const offline = fallback();

                if (offline !== null) {
                    return offline;
                }

                throw error;
            }
        },
    };

    return query as TOptions;
};

export const albumDetailQuery = <TOptions extends object>(options: TOptions, albumId: string) =>
    withOfflineFallback(options, () => offlineAlbumDetail(albumId));

export const albumArtistDetailQuery = <TOptions extends object>(
    options: TOptions,
    artistId: string,
) => withOfflineFallback(options, () => offlineAlbumArtistDetail(artistId));

export const artistAlbumListQuery = <TOptions extends object>(
    options: TOptions,
    artistId: string,
) => withOfflineFallback(options, () => offlineAlbumsForArtist(artistId));
