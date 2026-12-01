import { QueryFunctionContext, useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Suspense, useCallback, useMemo } from 'react';

import { api } from '/@/renderer/api';
import { queryKeys } from '/@/renderer/api/query-keys';
import {
    GridCarousel,
    GridCarouselSkeletonFallback,
    useGridCarouselContainerQuery,
} from '/@/renderer/components/grid-carousel/grid-carousel-v2';
import { DataRow, MemoizedItemCard } from '/@/renderer/components/item-card/item-card';
import { useDefaultItemListControls } from '/@/renderer/components/item-list/helpers/item-list-controls';
import { useGridRows } from '/@/renderer/components/item-list/helpers/use-grid-rows';
import { markServerUnreachable } from '/@/renderer/features/offline/offline-cooldown';
import {
    offlineAlbumArtistList,
    offlinePage,
    sortOfflineArtists,
} from '/@/renderer/features/offline/offline-songs';
import { useCurrentServerId } from '/@/renderer/store';
import {
    AlbumArtist,
    AlbumArtistListQuery,
    AlbumArtistListResponse,
    AlbumArtistListSort,
    LibraryItem,
    SortOrder,
} from '/@/shared/types/domain-types';
import { ItemListKey } from '/@/shared/types/types';

interface AlbumArtistCarouselProps {
    containerQuery?: ReturnType<typeof useGridCarouselContainerQuery>;
    excludeIds?: string[];
    /** Render the artist artwork as a circle instead of a square. */
    isRound?: boolean;
    /** Show downloaded artists when the server cannot be reached. */
    offlineFallback?: boolean;
    query?: Partial<Omit<AlbumArtistListQuery, 'startIndex'>>;
    queryKey?: QueryFunctionContext['queryKey'];
    rowCount?: number;
    sortBy: AlbumArtistListSort;
    sortOrder: SortOrder;
    title: React.ReactNode | string;
}

const BaseAlbumArtistInfiniteCarousel = (props: AlbumArtistCarouselProps & { rows: DataRow[] }) => {
    const {
        containerQuery,
        excludeIds,
        isRound,
        offlineFallback,
        query: additionalQuery,
        queryKey,
        rowCount = 1,
        rows,
        sortBy,
        sortOrder,
        title,
    } = props;
    const {
        data: albumArtists,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        refetch,
    } = useAlbumArtistListInfinite(
        sortBy,
        sortOrder,
        20,
        additionalQuery,
        queryKey,
        offlineFallback,
    );

    const controls = useDefaultItemListControls();

    const cards = useMemo(() => {
        // Flatten all pages and filter excluded IDs
        const allItems =
            albumArtists?.pages.flatMap((page: AlbumArtistListResponse) => page.items) || [];
        const filteredItems = excludeIds
            ? allItems.filter((albumArtist) => !excludeIds.includes(albumArtist.id))
            : allItems;

        return filteredItems.map((albumArtist: AlbumArtist) => ({
            content: (
                <MemoizedItemCard
                    controls={controls}
                    data={albumArtist}
                    enableDrag
                    imageFetchPriority="low"
                    isRound={isRound}
                    itemType={LibraryItem.ALBUM_ARTIST}
                    rows={rows}
                    type="poster"
                    withControls
                />
            ),
            id: albumArtist.id,
        }));
    }, [albumArtists, controls, excludeIds, isRound, rows]);

    const handleNextPage = useCallback(() => {}, []);

    const handlePrevPage = useCallback(() => {}, []);

    const handleRefresh = useCallback(() => {
        refetch();
    }, [refetch]);

    const firstPageItems = excludeIds
        ? albumArtists?.pages[0]?.items.filter(
              (albumArtist) => !excludeIds.includes(albumArtist.id),
          ) || []
        : albumArtists?.pages[0]?.items || [];

    if (firstPageItems.length === 0) {
        return null;
    }

    return (
        <GridCarousel
            cards={cards}
            containerQuery={containerQuery}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            loadNextPage={fetchNextPage}
            onNextPage={handleNextPage}
            onPrevPage={handlePrevPage}
            onRefresh={handleRefresh}
            placeholderItemType={LibraryItem.ALBUM_ARTIST}
            placeholderRows={rows}
            rowCount={rowCount}
            title={title}
        />
    );
};

export const AlbumArtistInfiniteCarousel = (props: AlbumArtistCarouselProps) => {
    const rows = useGridRows(LibraryItem.ALBUM_ARTIST, ItemListKey.ALBUM_ARTIST);

    return (
        <Suspense
            fallback={
                <GridCarouselSkeletonFallback
                    containerQuery={props.containerQuery}
                    placeholderItemType={LibraryItem.ALBUM_ARTIST}
                    placeholderRows={rows}
                    title={props.title}
                />
            }
        >
            <BaseAlbumArtistInfiniteCarousel {...props} rows={rows} />
        </Suspense>
    );
};

function useAlbumArtistListInfinite(
    sortBy: AlbumArtistListSort,
    sortOrder: SortOrder,
    itemLimit: number,
    additionalQuery?: Partial<Omit<AlbumArtistListQuery, 'startIndex'>>,
    overrideQueryKey?: QueryFunctionContext['queryKey'],
    offlineFallback?: boolean,
) {
    const serverId = useCurrentServerId();

    const defaultQueryKey = queryKeys.albumArtists.infiniteList(serverId, {
        sortBy,
        sortOrder,
        ...additionalQuery,
    });

    const query = useSuspenseInfiniteQuery<AlbumArtistListResponse>({
        getNextPageParam: (lastPage, _allPages, lastPageParam) => {
            if (lastPage.items.length < itemLimit) {
                return undefined;
            }

            const nextPageParam = Number(lastPageParam) + itemLimit;

            return String(nextPageParam);
        },
        initialPageParam: '0',
        queryFn: async ({ pageParam, signal }) => {
            const startIndex = Number(pageParam);

            try {
                return await api.controller.getAlbumArtistList({
                    apiClientProps: { serverId, signal },
                    query: {
                        limit: itemLimit,
                        sortBy,
                        sortOrder,
                        startIndex,
                        ...additionalQuery,
                    },
                });
            } catch (error) {
                if (isAxiosError(error) && !error.response) {
                    markServerUnreachable();
                }

                if (!offlineFallback) {
                    throw error;
                }

                const sorted = sortOfflineArtists(offlineAlbumArtistList(), sortBy, sortOrder);
                const items = offlinePage(sorted, startIndex, itemLimit);

                return { items, startIndex, totalRecordCount: items.length };
            }
        },
        queryKey: overrideQueryKey || defaultQueryKey,
    });

    return query;
}
