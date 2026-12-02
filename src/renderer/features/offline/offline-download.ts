import type { OfflineDownloadRequest } from '/@/shared/types/offline-types';
import type { QueryClient } from '@tanstack/react-query';

import isElectron from 'is-electron';

import { api } from '/@/renderer/api';
import { getItemImageUrl } from '/@/renderer/components/item-image/item-image';
import { useOfflineStore } from '/@/renderer/features/offline/offline-store';
import { getAlbumArtistSongsById, getArtistSongsById } from '/@/renderer/features/player/utils';
import { toast } from '/@/shared/components/toast/toast';
import { LibraryItem, Song, SongListSort, SortOrder } from '/@/shared/types/domain-types';
import { offlineItemKey } from '/@/shared/types/offline-types';

/**
 * Downloads the given songs for offline playback. The stream URL is resolved at
 * download time, so a transcode setting change later does not affect a file
 * that is already on disk.
 */
export const downloadSongsForOffline = async (
    songs: Song[],
    options?: { silent?: boolean },
): Promise<number> => {
    if (!isElectron() || songs.length === 0) {
        return 0;
    }

    const requests: OfflineDownloadRequest[] = [];

    for (const song of songs) {
        try {
            const url = await api.controller.getStreamUrl({
                apiClientProps: { serverId: song._serverId },
                query: {
                    id: song.id,
                    transcode: false,
                },
            });

            requests.push({
                imageUrl: song.imageId
                    ? (getItemImageUrl({
                          id: song.imageId,
                          itemType: LibraryItem.ALBUM,
                          serverId: song._serverId,
                          size: 300,
                      }) ?? null)
                    : null,
                key: offlineItemKey(song._serverId, song.id),
                serverId: song._serverId,
                song: {
                    album: song.album,
                    albumArtistId: song.albumArtists?.[0]?.id ?? song.artists?.[0]?.id,
                    albumArtistName: song.albumArtistName,
                    albumId: song.albumId,
                    artistName: song.artistName,
                    container: song.container,
                    discNumber: song.discNumber,
                    duration: song.duration,
                    genres: (song.genres ?? []).map((genre) => ({
                        id: genre.id,
                        name: genre.name,
                    })),
                    imageId: song.imageId,
                    mbzRecordingId: song.mbzRecordingId ?? null,
                    name: song.name,
                    releaseYear: song.releaseYear,
                    serverType: song._serverType,
                    trackNumber: song.trackNumber,
                },
                songId: song.id,
                url,
            });
        } catch {
            // Skip songs whose stream URL cannot be resolved, the rest still download
        }
    }

    const queued = await useOfflineStore.getState().actions.download(requests);

    if (!options?.silent) {
        toast.show({
            message:
                queued === requests.length
                    ? `Queued ${queued} of ${songs.length} tracks for download`
                    : `Queued ${queued} of ${songs.length} tracks, ${songs.length - queued} were already downloaded or skipped`,
            title: 'Download for offline',
        });
    }

    return queued;
};

/**
 * Fetches every track of the given artists and queues them. Works for the
 * regular artist view and the album-artist view, which use different filters.
 */
export const downloadArtistSongsForOffline = async (args: {
    artistIds: string[];
    mode: 'albumArtist' | 'artist';
    queryClient: QueryClient;
    serverId: string;
}) => {
    const { artistIds, mode, queryClient, serverId } = args;
    const fetcher = mode === 'albumArtist' ? getAlbumArtistSongsById : getArtistSongsById;
    const result = await fetcher({ id: artistIds, queryClient, serverId });

    return downloadSongsForOffline(result.items);
};

const LIBRARY_PAGE_SIZE = 500;

/** Walks the whole song list in pages and queues everything that is not local yet. */
export const downloadLibraryForOffline = async (args: {
    onProgress?: (loaded: number, total: null | number) => void;
    serverId: string;
}) => {
    const { onProgress, serverId } = args;
    const songs: Song[] = [];
    let startIndex = 0;
    let total: null | number = null;

    for (;;) {
        const page = await api.controller.getSongList({
            apiClientProps: { serverId },
            query: {
                limit: LIBRARY_PAGE_SIZE,
                sortBy: SongListSort.NAME,
                sortOrder: SortOrder.ASC,
                startIndex,
            },
        });

        if (total === null && typeof page.totalRecordCount === 'number') {
            total = page.totalRecordCount;
        }

        songs.push(...page.items);
        onProgress?.(songs.length, total);

        // Stop on short pages, empty pages and when the reported total is reached,
        // so a server that ignores startIndex cannot spin forever.
        if (page.items.length === 0 || page.items.length < LIBRARY_PAGE_SIZE) {
            break;
        }

        if (total !== null && songs.length >= total) {
            break;
        }

        startIndex += LIBRARY_PAGE_SIZE;
    }

    return downloadSongsForOffline(songs);
};
