import { useQuery } from '@tanstack/react-query';
import isElectron from 'is-electron';
import { useEffect, useRef } from 'react';

import { api } from '/@/renderer/api';
import { useOfflineStore } from '/@/renderer/features/offline/offline-store';
import { TranscodingConfig } from '/@/renderer/store';
import { QueueSong } from '/@/shared/types/domain-types';
import { OfflineItem, offlineItemUrl } from '/@/shared/types/offline-types';

const offlineUrlFor = (item: OfflineItem | undefined): string | undefined =>
    item ? offlineItemUrl(item.key) : undefined;

export function useSongUrl(
    song: QueueSong | undefined,
    current: boolean,
    transcode: Partial<TranscodingConfig>,
): string | undefined {
    const prior = useRef(['', '']);

    const offlineItem = useOfflineStore((state) =>
        song ? state.items[`${song._serverId}:${song.id}`] : undefined,
    );
    // A downloaded track always plays from disk: it is the same audio, it works
    // when the server is gone, and it keeps the local file the user asked for.
    const preferOffline = Boolean(offlineItem);

    const shouldReusePrior = Boolean(
        !preferOffline &&
        song?._serverId &&
        current &&
        prior.current[0] === song._uniqueId &&
        prior.current[1],
    );

    const { data: queryStreamUrl } = useQuery({
        enabled: Boolean(song?._serverId) && !shouldReusePrior && !preferOffline,
        queryFn: () =>
            api.controller.getStreamUrl({
                apiClientProps: { serverId: song!._serverId },
                query: {
                    bitrate: transcode.bitrate,
                    format: transcode.format,
                    id: song!.id,
                    maxSampleRate: transcode.maxSampleRate,
                    transcode: transcode.enabled ?? false,
                },
            }),
        queryKey: [
            song?._serverId,
            'stream-url',
            song?.id,
            shouldReusePrior ? 'reuse-prior' : transcode.bitrate,
            shouldReusePrior ? 'reuse-prior' : transcode.format,
            shouldReusePrior ? 'reuse-prior' : transcode.maxSampleRate,
            shouldReusePrior ? 'reuse-prior' : transcode.enabled,
        ] as const,
        staleTime: 60 * 1000,
    });

    useEffect(() => {
        if (!song?._serverId) {
            prior.current = ['', ''];

            return;
        }

        if (!queryStreamUrl) {
            return;
        }

        // Save resolved URL to avoid restarting current track on transcode setting changes.
        prior.current = [song._uniqueId, queryStreamUrl];
    }, [song?._serverId, song?._uniqueId, queryStreamUrl]);

    useEffect(() => {
        if (!song?._serverId) {
            prior.current = ['', ''];
        }
    }, [song?._serverId]);

    if (shouldReusePrior) {
        return prior.current[1];
    }

    if (preferOffline) {
        return offlineUrlFor(offlineItem);
    }

    return queryStreamUrl;
}

export const getSongUrl = async (
    song: QueueSong,
    transcode: Partial<TranscodingConfig>,
    skipAutoTranscode?: boolean,
    forRenderer?: boolean,
    startTime?: number,
) => {
    const offlineItem = useOfflineStore.getState().items[`${song._serverId}:${song.id}`];

    if (offlineItem && isElectron()) {
        // mpv is a native process and plays the file straight from disk
        const filePath = await window.api.offline.getPath(offlineItem.key);

        if (filePath) {
            return filePath;
        }
    }

    const url = await api.controller.getStreamUrl({
        apiClientProps: { serverId: song._serverId },
        query: {
            bitrate: transcode.bitrate,
            container: song.container,
            format: transcode.format,
            forRenderer,
            id: song.id,
            maxSampleRate: transcode.maxSampleRate,
            sampleRate: song.sampleRate,
            skipAutoTranscode,
            startTime,
            transcode: transcode.enabled ?? false,
        },
    });

    return url;
};
