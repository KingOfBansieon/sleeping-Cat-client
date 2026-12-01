import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { api } from '/@/renderer/api';
import {
    downloadArtistSongsForOffline,
    downloadSongsForOffline,
} from '/@/renderer/features/offline/offline-download';
import { useOfflineStore } from '/@/renderer/features/offline/offline-store';
import { useOfflineMode } from '/@/renderer/store/settings.store';
import { ContextMenu } from '/@/shared/components/context-menu/context-menu';
import { toast } from '/@/shared/components/toast/toast';
import { Song, SongListSort, SortOrder } from '/@/shared/types/domain-types';

interface OfflineDownloadActionProps {
    items: Song[];
}

/** Download the selected tracks, or remove them when they are already offline. */
export const OfflineDownloadAction = ({ items }: OfflineDownloadActionProps) => {
    const { t } = useTranslation();
    const offlineMode = useOfflineMode();
    const offlineItems = useOfflineStore((state) => state.items);
    const remove = useOfflineStore((state) => state.actions.remove);

    const keys = items.map((item) => `${item._serverId}:${item.id}`);
    const allDownloaded = keys.length > 0 && keys.every((key) => Boolean(offlineItems[key]));

    const onSelect = useCallback(() => {
        if (allDownloaded) {
            void Promise.all(keys.map((key) => remove(key)));

            return;
        }

        void downloadSongsForOffline(items);
    }, [allDownloaded, items, keys, remove]);

    // Without a server there is nothing to download, so the entry is hidden.
    if (offlineMode) {
        return null;
    }

    return (
        <ContextMenu.Item
            disabled={items.length === 0}
            leftIcon={allDownloaded ? 'delete' : 'download'}
            onSelect={onSelect}
        >
            {allDownloaded ? t('offline.remove') : t('offline.download')}
        </ContextMenu.Item>
    );
};

interface OfflineAlbumDownloadActionProps {
    albumIds: string[];
    serverId: string;
}

export const OfflineAlbumDownloadAction = ({
    albumIds,
    serverId,
}: OfflineAlbumDownloadActionProps) => {
    const { t } = useTranslation();
    const queryClient = useQueryClient();

    const onSelect = useCallback(async () => {
        try {
            const result = await queryClient.fetchQuery({
                queryFn: async ({ signal }) =>
                    api.controller.getSongList({
                        apiClientProps: { serverId, signal },
                        query: {
                            albumIds,
                            sortBy: SongListSort.ALBUM,
                            sortOrder: SortOrder.ASC,
                            startIndex: 0,
                        },
                    }),
                queryKey: ['offline', 'album-songs', serverId, albumIds.join(',')],
                staleTime: 1000 * 60,
            });

            if (result.items.length === 0) {
                toast.warn({
                    message: t('offline.emptyAlbum'),
                    title: t('offline.download'),
                });

                return;
            }

            await downloadSongsForOffline(result.items);
        } catch (error) {
            toast.error({
                message: error instanceof Error ? error.message : String(error),
                title: t('offline.download'),
            });
        }
    }, [albumIds, queryClient, serverId, t]);

    return (
        <ContextMenu.Item disabled={albumIds.length === 0} leftIcon="download" onSelect={onSelect}>
            {t('offline.download')}
        </ContextMenu.Item>
    );
};

interface OfflineArtistDownloadActionProps {
    artistIds: string[];
    mode: 'albumArtist' | 'artist';
    serverId?: string;
}

export const OfflineArtistDownloadAction = ({
    artistIds,
    mode,
    serverId,
}: OfflineArtistDownloadActionProps) => {
    const { t } = useTranslation();
    const queryClient = useQueryClient();

    const onSelect = useCallback(async () => {
        if (!serverId) {
            return;
        }

        try {
            await downloadArtistSongsForOffline({ artistIds, mode, queryClient, serverId });
        } catch (error) {
            toast.error({
                message: error instanceof Error ? error.message : String(error),
                title: t('offline.download'),
            });
        }
    }, [artistIds, mode, queryClient, serverId, t]);

    if (!serverId) {
        return null;
    }

    return (
        <ContextMenu.Item disabled={artistIds.length === 0} leftIcon="download" onSelect={onSelect}>
            {t('offline.download')}
        </ContextMenu.Item>
    );
};
