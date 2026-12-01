import type { OfflineItem } from '/@/shared/types/offline-types';

import { closeAllModals, openModal } from '@mantine/modals';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
    GridCarousel,
    useGridCarouselContainerQuery,
} from '/@/renderer/components/grid-carousel/grid-carousel-v2';
import { DataRow, MemoizedItemCard } from '/@/renderer/components/item-card/item-card';
import { getItemImageUrl } from '/@/renderer/components/item-image/item-image';
import { NativeScrollArea } from '/@/renderer/components/native-scroll-area/native-scroll-area';
import {
    OfflineQueue,
    OfflineQueueIndicator,
} from '/@/renderer/features/offline/components/offline-queue';
import { formatBytes } from '/@/renderer/features/offline/format-bytes';
import { downloadLibraryForOffline } from '/@/renderer/features/offline/offline-download';
import {
    groupOfflineItemsByAlbum,
    groupOfflineItemsByArtist,
    offlineAlbumFromItems,
    offlineArtistFromItems,
    offlineItemToSong,
    sortOfflineItems,
} from '/@/renderer/features/offline/offline-songs';
import { useOfflineStore } from '/@/renderer/features/offline/offline-store';
import { usePlayer } from '/@/renderer/features/player/context/player-context';
import { AnimatedPage } from '/@/renderer/features/shared/components/animated-page';
import { LibraryContainer } from '/@/renderer/features/shared/components/library-container';
import { LibraryHeaderBar } from '/@/renderer/features/shared/components/library-header-bar';
import { PageErrorBoundary } from '/@/renderer/features/shared/components/page-error-boundary';
import { useCurrentServer, useWindowSettings } from '/@/renderer/store';
import { useOfflineMode } from '/@/renderer/store/settings.store';
import { ActionIcon } from '/@/shared/components/action-icon/action-icon';
import { Button } from '/@/shared/components/button/button';
import { Divider } from '/@/shared/components/divider/divider';
import { Group } from '/@/shared/components/group/group';
import { Icon } from '/@/shared/components/icon/icon';
import { ConfirmModal } from '/@/shared/components/modal/modal';
import { Paper } from '/@/shared/components/paper/paper';
import { Progress } from '/@/shared/components/progress/progress';
import { Stack } from '/@/shared/components/stack/stack';
import { TextTitle } from '/@/shared/components/text-title/text-title';
import { Text } from '/@/shared/components/text/text';
import { toast } from '/@/shared/components/toast/toast';
import { Album, AlbumArtist, LibraryItem } from '/@/shared/types/domain-types';
import { Platform } from '/@/shared/types/types';
import { Play } from '/@/shared/types/types';

/** Rows rendered at once: a library download has thousands of tracks. */
const TRACK_PAGE_SIZE = 250;

interface OfflineTrackRowProps {
    item: OfflineItem;
    onPlay: (item: OfflineItem) => void;
    onRemove: (item: OfflineItem) => void;
}

const OfflineTrackRow = memo(({ item, onPlay, onRemove }: OfflineTrackRowProps) => {
    const { t } = useTranslation();

    return (
        <Group gap="sm" p="xs" wrap="nowrap">
            <ActionIcon
                aria-label={t('offline.play')}
                icon="mediaPlay"
                onClick={() => onPlay(item)}
                size="md"
                tooltip={{ label: t('offline.play'), openDelay: 0 }}
                variant="subtle"
            />
            <Text isMuted size="sm" style={{ width: 24 }} ta="right">
                {item.song.trackNumber || ''}
            </Text>
            <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
                <Text size="sm" truncate>
                    {item.song.name}
                </Text>
                <Text isMuted size="xs" truncate>
                    {[item.song.albumArtistName || item.song.artistName, item.song.album]
                        .filter(Boolean)
                        .join(' - ')}
                </Text>
            </Stack>
            <Text isMuted size="xs" style={{ flexShrink: 0 }}>
                {formatBytes(item.size)}
            </Text>
            <ActionIcon
                aria-label={t('offline.remove')}
                icon="delete"
                onClick={() => onRemove(item)}
                size="md"
                tooltip={{ label: t('offline.remove'), openDelay: 0 }}
                variant="subtle"
            />
        </Group>
    );
});

const OfflineRoute = () => {
    const { t } = useTranslation();
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const containerQuery = useGridCarouselContainerQuery();
    const { windowBarStyle } = useWindowSettings();
    const offlineMode = useOfflineMode();
    const items = useOfflineStore((state) => state.items);
    const status = useOfflineStore((state) => state.status);
    const actions = useOfflineStore((state) => state.actions);
    const currentServer = useCurrentServer();
    const serverId = currentServer?.id;
    const { addToQueueByData } = usePlayer();
    const [libraryLoading, setLibraryLoading] = useState(false);
    const [libraryProgress, setLibraryProgress] = useState<null | {
        loaded: number;
        total: null | number;
    }>(null);
    const coverBackfill = useRef(false);
    const [visibleTrackCount, setVisibleTrackCount] = useState(TRACK_PAGE_SIZE);

    const sorted = useMemo(() => sortOfflineItems(Object.values(items)), [items]);
    const visibleTracks = useMemo(
        () => sorted.slice(0, visibleTrackCount),
        [sorted, visibleTrackCount],
    );
    const albumGroups = useMemo(() => groupOfflineItemsByAlbum(sorted), [sorted]);
    const artistGroups = useMemo(() => groupOfflineItemsByArtist(sorted), [sorted]);

    // Artwork is stored next to the track, older downloads get it here once.
    useEffect(() => {
        if (coverBackfill.current || sorted.length === 0) {
            return;
        }

        const missing = sorted
            .filter((item) => !item.imageFileName && item.song.imageId)
            .map((item) => ({
                imageUrl:
                    getItemImageUrl({
                        id: item.song.imageId as string,
                        itemType: LibraryItem.ALBUM,
                        serverId: item.serverId,
                        size: 300,
                    }) ?? '',
                key: item.key,
            }))
            .filter((request) => request.imageUrl.length > 0);

        if (missing.length === 0) {
            return;
        }

        coverBackfill.current = true;
        void actions.fetchCovers(missing).then((updated) => {
            if (updated > 0) {
                toast.show({
                    message: t('offline.coversBackfilled', { count: updated }),
                    title: t('offline.title'),
                });
            }
        });
    }, [actions, sorted, t]);

    const playItems = useCallback(
        (group: typeof sorted, playType: Play = Play.NOW) => {
            const songs = group.map((item) => offlineItemToSong(item));

            if (songs.length === 0) {
                return;
            }

            addToQueueByData(songs, playType, songs[0].id);
        },
        [addToQueueByData],
    );

    const albumRows = useMemo<DataRow[]>(
        () => [
            {
                format: (data) => (data as Album).name,
                id: 'name',
            },
            {
                format: (data) => {
                    const album = data as Album;

                    return [
                        album.albumArtistName,
                        t('offline.trackCount', { count: album.songCount ?? 0 }),
                        formatBytes(album.size ?? 0),
                    ]
                        .filter(Boolean)
                        .join(' - ');
                },
                id: 'offlineMeta',
                isMuted: true,
            },
        ],
        [t],
    );

    const artistRows = useMemo<DataRow[]>(
        () => [
            {
                format: (data) => (data as AlbumArtist).name,
                id: 'name',
            },
            {
                format: (data) => {
                    const artist = data as AlbumArtist;

                    return [
                        t('offline.albumCount', { count: artist.albumCount ?? 0 }),
                        t('offline.trackCount', { count: artist.songCount ?? 0 }),
                    ].join(' - ');
                },
                id: 'offlineMeta',
                isMuted: true,
            },
        ],
        [t],
    );

    const albumCards = useMemo(
        () =>
            albumGroups.map((group) => {
                const album = offlineAlbumFromItems(group);

                return {
                    content: (
                        <MemoizedItemCard
                            controls={{
                                onPlay: ({ playType }) => playItems(group, playType),
                            }}
                            data={album}
                            enableNavigation={Boolean(group[0].song.albumId)}
                            imageFetchPriority="low"
                            itemType={LibraryItem.ALBUM}
                            rows={albumRows}
                            type="poster"
                            withControls
                        />
                    ),
                    id: album.id,
                };
            }),
        [albumGroups, albumRows, playItems],
    );

    const artistCards = useMemo(
        () =>
            artistGroups.map((group) => {
                const artist = offlineArtistFromItems(group);

                return {
                    content: (
                        <MemoizedItemCard
                            controls={{
                                onPlay: ({ playType }) => playItems(group, playType),
                            }}
                            data={artist}
                            imageFetchPriority="low"
                            itemType={LibraryItem.ALBUM_ARTIST}
                            rows={artistRows}
                            type="poster"
                            withControls
                        />
                    ),
                    id: artist.id,
                };
            }),
        [artistGroups, artistRows, playItems],
    );

    const downloadLibrary = useCallback(async () => {
        if (!serverId) {
            return;
        }

        setLibraryLoading(true);

        try {
            const queued = await downloadLibraryForOffline({
                onProgress: (loaded, total) => setLibraryProgress({ loaded, total }),
                serverId,
            });

            toast.show({
                message: t('offline.downloadLibraryStarted', { count: queued }),
                title: t('offline.title'),
            });
        } catch (error) {
            toast.error({
                message: error instanceof Error ? error.message : String(error),
                title: t('offline.title'),
            });
        } finally {
            setLibraryLoading(false);
            setLibraryProgress(null);
        }
    }, [serverId, t]);

    const openLibraryModal = useCallback(() => {
        openModal({
            children: (
                <ConfirmModal
                    labels={{ cancel: t('common.cancel'), confirm: t('offline.confirmDownload') }}
                    onConfirm={() => {
                        closeAllModals();
                        void downloadLibrary();
                    }}
                >
                    <Text>{t('offline.downloadLibraryConfirm')}</Text>
                </ConfirmModal>
            ),
            title: t('offline.downloadLibraryTitle'),
        });
    }, [downloadLibrary, t]);

    const libraryButton = offlineMode ? null : (
        <Button
            disabled={!serverId}
            leftSection={<Icon icon="library" />}
            loading={libraryLoading}
            onClick={openLibraryModal}
            variant="filled"
        >
            {libraryProgress
                ? t('offline.collecting', { count: libraryProgress.loaded })
                : t('offline.downloadLibrary')}
        </Button>
    );

    const playItem = useCallback((item: OfflineItem) => playItems([item]), [playItems]);

    const removeItem = useCallback(
        (item: OfflineItem) => {
            void actions.remove(item.key).then(() =>
                toast.success({
                    message: item.song.name,
                    title: t('offline.removed'),
                }),
            );
        },
        [actions, t],
    );

    return (
        <AnimatedPage>
            <NativeScrollArea ref={scrollAreaRef}>
                <LibraryContainer>
                    <Stack
                        gap="2xl"
                        mb="5rem"
                        pt={windowBarStyle === Platform.WEB ? '5rem' : '3rem'}
                        px="2rem"
                        ref={containerQuery.ref}
                        style={{ minHeight: 0 }}
                    >
                        <div
                            style={{
                                backgroundColor: 'var(--theme-colors-background)',
                                marginLeft: 'calc(-1 * 2rem)',
                                marginRight: 'calc(-1 * 2rem)',
                                paddingBottom: '0.5rem',
                                paddingLeft: '2rem',
                                paddingRight: '2rem',
                                paddingTop: '0.5rem',
                                position: 'sticky',
                                top: 0,
                                zIndex: 10,
                            }}
                        >
                            <LibraryHeaderBar>
                                <LibraryHeaderBar.Title>
                                    {t('offline.title')}
                                </LibraryHeaderBar.Title>
                                <Group gap="xs" wrap="nowrap">
                                    {libraryLoading && (
                                        <Group gap="xs" wrap="nowrap">
                                            <Progress
                                                animated
                                                radius="xl"
                                                size="md"
                                                striped
                                                style={{ width: 120 }}
                                                value={
                                                    libraryProgress?.total
                                                        ? Math.round(
                                                              (libraryProgress.loaded /
                                                                  libraryProgress.total) *
                                                                  100,
                                                          )
                                                        : 100
                                                }
                                            />
                                            <Text isMuted size="xs">
                                                {libraryProgress
                                                    ? t('offline.progressValue', {
                                                          done: libraryProgress.loaded,
                                                          total: libraryProgress.total ?? '?',
                                                      })
                                                    : t('offline.downloadLibrary')}
                                            </Text>
                                        </Group>
                                    )}
                                    <OfflineQueueIndicator />
                                    <ActionIcon
                                        aria-label={t('offline.openFolder')}
                                        icon="folder"
                                        onClick={() => void actions.openFolder()}
                                        size="lg"
                                        tooltip={{ label: t('offline.openFolder'), openDelay: 0 }}
                                        variant="subtle"
                                    />
                                    <ActionIcon
                                        aria-label={t('offline.removeAll')}
                                        disabled={sorted.length === 0}
                                        icon="delete"
                                        onClick={() => void actions.clear()}
                                        size="lg"
                                        tooltip={{ label: t('offline.removeAll'), openDelay: 0 }}
                                        variant="subtle"
                                    />
                                    {libraryButton}
                                </Group>
                            </LibraryHeaderBar>
                        </div>
                        <Group gap="md" justify="space-between" wrap="wrap">
                            <Text isMuted size="sm">
                                {t('offline.storageValue', {
                                    count: status?.count ?? 0,
                                    size: formatBytes(status?.size ?? 0),
                                })}
                            </Text>
                            {sorted.length > 0 && (
                                <Button
                                    leftSection={<Icon icon="mediaPlay" />}
                                    onClick={() => playItems(sorted)}
                                    variant="subtle"
                                >
                                    {t('offline.playAll')}
                                </Button>
                            )}
                        </Group>

                        <OfflineQueue />

                        {sorted.length === 0 ? (
                            <Paper p="xl" radius="md">
                                <Stack align="center" gap="sm">
                                    <Icon icon="download" size={48} />
                                    <TextTitle order={4}>{t('offline.emptyTitle')}</TextTitle>
                                    <Text isMuted maw={480} size="sm" ta="center">
                                        {t('offline.empty')}
                                    </Text>
                                    {libraryButton}
                                </Stack>
                            </Paper>
                        ) : (
                            <>
                                {albumCards.length > 0 && (
                                    <GridCarousel
                                        cards={albumCards}
                                        containerQuery={containerQuery}
                                        onNextPage={() => {}}
                                        onPrevPage={() => {}}
                                        rowCount={1}
                                        title={t('offline.albums')}
                                    />
                                )}
                                {artistCards.length > 0 && (
                                    <GridCarousel
                                        cards={artistCards}
                                        containerQuery={containerQuery}
                                        onNextPage={() => {}}
                                        onPrevPage={() => {}}
                                        rowCount={1}
                                        title={t('offline.artists')}
                                    />
                                )}
                                <Stack gap="sm">
                                    <TextTitle fw={700} order={3}>
                                        {t('offline.tracks')}
                                    </TextTitle>
                                    <Divider />
                                    <Stack gap={0}>
                                        {visibleTracks.map((item) => (
                                            <OfflineTrackRow
                                                item={item}
                                                key={item.key}
                                                onPlay={playItem}
                                                onRemove={removeItem}
                                            />
                                        ))}
                                    </Stack>
                                    {sorted.length > visibleTracks.length && (
                                        <Group justify="center" mt="sm">
                                            <Button
                                                onClick={() =>
                                                    setVisibleTrackCount(
                                                        (count) => count + TRACK_PAGE_SIZE,
                                                    )
                                                }
                                                variant="subtle"
                                            >
                                                {t('offline.showMoreTracks', {
                                                    count: Math.min(
                                                        TRACK_PAGE_SIZE,
                                                        sorted.length - visibleTracks.length,
                                                    ),
                                                })}
                                            </Button>
                                        </Group>
                                    )}
                                </Stack>
                            </>
                        )}
                    </Stack>
                </LibraryContainer>
            </NativeScrollArea>
        </AnimatedPage>
    );
};

const OfflineRouteWithBoundary = () => {
    return (
        <PageErrorBoundary>
            <OfflineRoute />
        </PageErrorBoundary>
    );
};

export default OfflineRouteWithBoundary;
