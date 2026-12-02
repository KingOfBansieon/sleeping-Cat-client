import type { OfflineItem } from '/@/shared/types/offline-types';

import { getItemImageUrl } from '/@/renderer/components/item-image/item-image';
import { useOfflineStore } from '/@/renderer/features/offline/offline-store';
import { sortSongList } from '/@/shared/api/utils';
import {
    Album,
    AlbumArtist,
    AlbumArtistListSort,
    AlbumListResponse,
    AlbumListSort,
    Genre,
    LibraryItem,
    RelatedArtist,
    ServerType,
    Song,
    SongListSort,
    SortOrder,
} from '/@/shared/types/domain-types';
import { offlineCoverUrl } from '/@/shared/types/offline-types';

/**
 * Rebuilds a song from the offline index. The player and the list views only
 * need the metadata that was stored at download time, so everything else gets a
 * neutral default and the track plays from the local file.
 */
export const offlineItemToSong = (item: OfflineItem): Song => {
    const meta = item.song;

    // The artist entries are what makes artist links (player bar, album header)
    // and artist filters work without a server, so they are rebuilt from the
    // stored meta instead of staying empty.
    const albumArtist: RelatedArtist = {
        id: meta.albumArtistId || meta.albumArtistName || meta.artistName,
        imageId: meta.imageId ?? null,
        imageUrl: null,
        name: meta.albumArtistName || meta.artistName,
        userFavorite: false,
        userRating: null,
    };
    const artist: RelatedArtist = { ...albumArtist, name: meta.artistName || albumArtist.name };
    const genres: Genre[] = (meta.genres ?? []).map((genre) => ({
        _itemType: LibraryItem.GENRE,
        _serverId: item.serverId,
        _serverType: meta.serverType as ServerType,
        albumCount: null,
        id: genre.id,
        imageId: null,
        imageUrl: null,
        name: genre.name,
        songCount: null,
    }));

    return {
        _itemType: LibraryItem.SONG,
        _serverId: item.serverId,
        _serverType: meta.serverType as ServerType,
        album: meta.album,
        albumArtistName: meta.albumArtistName,
        albumArtists: albumArtist.id ? [albumArtist] : [],
        albumId: meta.albumId,
        artistName: meta.artistName,
        artists: artist.name ? [artist] : [],
        bitDepth: null,
        bitRate: 0,
        blurHash: null,
        bpm: null,
        channels: null,
        codec: meta.container,
        comment: null,
        compilation: null,
        container: meta.container,
        createdAt: item.downloadedAt,
        date: null,
        discNumber: meta.discNumber,
        discSubtitle: null,
        duration: meta.duration,
        explicitStatus: null,
        folderId: null,
        gain: null,
        genres,
        id: item.songId,
        imageId: meta.imageId,
        imageUrl: coverUrl([item]),
        lastPlayedAt: null,
        libraryId: null,
        libraryName: null,
        lyrics: null,
        mbzAlbumId: null,
        mbzAlbumType: null,
        mbzRecordingId: meta.mbzRecordingId ?? null,
        mbzReleaseGroupId: null,
        mbzTrackId: null,
        missing: false,
        name: meta.name,
        originalDate: null,
        originalYear: meta.releaseYear,
        participants: null,
        path: null,
        peak: null,
        playCount: 0,
        releaseDate: null,
        releaseYear: meta.releaseYear,
        sampleRate: null,
        size: item.size,
        sortName: meta.name,
        tags: null,
        thumbHash: null,
        trackNumber: meta.trackNumber,
        trackSubtitle: null,
        updatedAt: item.downloadedAt,
        userFavorite: false,
        userRating: null,
        year: meta.releaseYear,
    };
};

export const sortOfflineItems = (items: OfflineItem[]): OfflineItem[] =>
    [...items].sort((a, b) => {
        const albumCompare = (a.song.album ?? '').localeCompare(b.song.album ?? '');

        if (albumCompare !== 0) {
            return albumCompare;
        }

        if (a.song.discNumber !== b.song.discNumber) {
            return a.song.discNumber - b.song.discNumber;
        }

        return a.song.trackNumber - b.song.trackNumber;
    });

/**
 * Prefers the cover that was stored with the download and falls back to the
 * server url, which still resolves while the server is reachable.
 */
const coverUrl = (items: OfflineItem[]) => {
    const withCover = items.find((item) => item.imageFileName);

    if (withCover) {
        return offlineCoverUrl(withCover.key);
    }

    const first = items[0];

    if (!first?.song.imageId) {
        return null;
    }

    return (
        getItemImageUrl({
            id: first.song.imageId,
            itemType: LibraryItem.ALBUM,
            serverId: first.serverId,
            size: 300,
        }) ?? null
    );
};

/**
 * Builds an album from the downloaded tracks of that album. Only the fields the
 * cards and list headers read are filled, everything else stays at a neutral
 * default because the server is not necessarily reachable.
 */
export const offlineAlbumFromItems = (items: OfflineItem[]): Album => {
    const first = items[0];
    const meta = first.song;
    const albumArtist: RelatedArtist = {
        id: meta.albumArtistId || meta.albumArtistName || meta.artistName,
        imageId: meta.imageId ?? null,
        imageUrl: null,
        name: meta.albumArtistName || meta.artistName,
        userFavorite: false,
        userRating: null,
    };

    return {
        _itemType: LibraryItem.ALBUM,
        _serverId: first.serverId,
        _serverType: meta.serverType as ServerType,
        albumArtistName: meta.albumArtistName || meta.artistName,
        albumArtists: albumArtist.id ? [albumArtist] : [],
        artists: albumArtist.id ? [albumArtist] : [],
        blurHash: null,
        comment: null,
        createdAt: first.downloadedAt,
        discs: null,
        dominantColor: null,
        duration: items.reduce((sum, item) => sum + item.song.duration, 0),
        explicitStatus: null,
        gain: null,
        genres: [],
        id: meta.albumId || first.key,
        imageId: meta.imageId,
        imageUrl: coverUrl(items),
        isCompilation: null,
        lastPlayedAt: null,
        mbzId: null,
        mbzReleaseGroupId: null,
        missing: false,
        name: meta.album ?? meta.name,
        originalDate: null,
        originalYear: meta.releaseYear,
        participants: null,
        peak: null,
        playCount: 0,
        ratedAt: null,
        recordLabels: [],
        releaseDate: null,
        releaseType: null,
        releaseTypes: [],
        releaseYear: meta.releaseYear,
        size: items.reduce((sum, item) => sum + item.size, 0),
        songCount: items.length,
        sortName: meta.album ?? meta.name,
        starredAt: null,
        tags: null,
        thumbHash: null,
        trackYearRange: null,
        updatedAt: first.downloadedAt,
        userFavorite: false,
        userRating: null,
        version: null,
    };
};

/**
 * Builds an artist from the downloaded tracks of that artist. Artist artwork is
 * not part of the offline index, so the cover of one of their albums is used.
 */
export const offlineArtistFromItems = (items: OfflineItem[]): AlbumArtist => {
    const first = items[0];
    const meta = first.song;
    const albumIds = new Set(items.map((item) => item.song.albumId));

    return {
        _itemType: LibraryItem.ALBUM_ARTIST,
        _serverId: first.serverId,
        _serverType: meta.serverType as ServerType,
        albumCount: albumIds.size,
        biography: null,
        blurHash: null,
        dominantColor: null,
        duration: items.reduce((sum, item) => sum + item.song.duration, 0),
        genres: [],
        id: offlineArtistId(first),
        imageId: meta.imageId,
        imageUrl:
            coverUrl(items) ??
            (meta.albumArtistId
                ? (getItemImageUrl({
                      id: meta.albumArtistId,
                      itemType: LibraryItem.ALBUM_ARTIST,
                      serverId: first.serverId,
                      size: 300,
                  }) ?? '')
                : ''),
        lastPlayedAt: null,
        mbz: null,
        missing: false,
        name: meta.albumArtistName || meta.artistName,
        playCount: 0,
        ratedAt: null,
        similarArtists: null,
        songCount: items.length,
        starredAt: null,
        thumbHash: null,
        userFavorite: false,
        userRating: null,
    };
};

const groupBy = (items: OfflineItem[], getKey: (item: OfflineItem) => string) => {
    const groups = new Map<string, OfflineItem[]>();

    for (const item of items) {
        const key = getKey(item);
        const group = groups.get(key);

        if (group) {
            group.push(item);
        } else {
            groups.set(key, [item]);
        }
    }

    return Array.from(groups.values());
};

export const groupOfflineItemsByAlbum = (items: OfflineItem[]) =>
    groupBy(items, (item) => item.song.albumId || item.song.album || item.song.name);

export const groupOfflineItemsByArtist = (items: OfflineItem[]) =>
    groupBy(items, (item) => offlineArtistId(item) || item.song.album || '');

/** Recovers the artist identity of an item, name based for older downloads. */
export const offlineArtistId = (item: OfflineItem) =>
    item.song.albumArtistId || item.song.albumArtistName || item.song.artistName;

export const offlineItemsForAlbum = (albumId: string) => {
    const exact = offlineLists().byAlbumId.get(albumId);

    if (exact) {
        return exact;
    }

    // Album ids from the server and from older downloads do not always match, so
    // the album name is the last resort before the caller asks the server.
    const names = new Set([albumId, decodeURIComponent(albumId)]);

    return Object.values(useOfflineStore.getState().items).filter(
        (item) => item.key === albumId || (item.song.album ? names.has(item.song.album) : false),
    );
};

/** decodeURIComponent throws on malformed input (e.g. a stray '%'), ids may contain it. */
const safeDecode = (value: string) => {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
};

/** Matches an item to an artist id or name, including the URL-encoded form of a name. */
const matchesArtist = (item: OfflineItem, artistId: string) => {
    const decoded = safeDecode(artistId);

    return (
        item.song.albumArtistId === artistId ||
        item.song.albumArtistName === artistId ||
        item.song.artistName === artistId ||
        item.song.albumArtistName === decoded ||
        item.song.artistName === decoded
    );
};

export const offlineItemsForArtist = (artistId: string) =>
    Object.values(useOfflineStore.getState().items).filter((item) => matchesArtist(item, artistId));

const toAlbumListResponse = (groups: OfflineItem[][]): AlbumListResponse => {
    const items = groups.map((group) => offlineAlbumFromItems(group));

    return { items, startIndex: 0, totalRecordCount: items.length };
};

/** Album detail as the album page expects it, including its downloaded tracks. */
export const offlineAlbumDetail = (albumId: string): Album | null => {
    const items = offlineItemsForAlbum(albumId);

    if (items.length === 0) {
        return null;
    }

    return { ...offlineAlbumFromItems(items), songs: items.map((item) => offlineItemToSong(item)) };
};

export const offlineAlbumArtistDetail = (artistId: string): AlbumArtist | null => {
    const items = offlineItemsForArtist(artistId);

    if (items.length === 0) {
        return null;
    }

    return { ...offlineArtistFromItems(items), id: offlineArtistId(items[0]) || artistId };
};

export const offlineAlbumsForArtist = (artistId: string): AlbumListResponse =>
    toAlbumListResponse(groupOfflineItemsByAlbum(offlineItemsForArtist(artistId)));

/** Songs for a queue fetch, used when the server cannot be reached. */
export const offlineSongsForItemType = (itemType: LibraryItem, ids: string[]): Song[] => {
    const items: OfflineItem[] = [];

    for (const id of ids) {
        if (itemType === LibraryItem.ALBUM) {
            items.push(...offlineItemsForAlbum(id));
        } else if (itemType === LibraryItem.ALBUM_ARTIST || itemType === LibraryItem.ARTIST) {
            items.push(...offlineItemsForArtist(id));
        } else if (itemType === LibraryItem.SONG) {
            const item = useOfflineStore.getState().items[id];
            items.push(
                ...Object.values(useOfflineStore.getState().items).filter(
                    (entry) => entry.songId === id || entry.key === id || entry === item,
                ),
            );
        }
    }

    return sortOfflineItems(items).map((item) => offlineItemToSong(item));
};

interface OfflineLists {
    albums: Album[];
    albumsShuffled: Album[];
    artists: AlbumArtist[];
    artistsShuffled: AlbumArtist[];
    byAlbumId: Map<string, OfflineItem[]>;
    byArtist: Map<string, OfflineItem[]>;
    items: Record<string, OfflineItem>;
    songs: Song[];
}

let listCache: null | OfflineLists = null;

const addToGroup = (map: Map<string, OfflineItem[]>, key: string, item: OfflineItem) => {
    const group = map.get(key);

    if (group) {
        group.push(item);
    } else {
        map.set(key, [item]);
    }
};

/**
 * Building the song and album objects for the whole library costs a few
 * milliseconds each call, and the list views call it on every page. The result
 * is cached until the offline index itself changes.
 */
const offlineLists = (): OfflineLists => {
    const items = useOfflineStore.getState().items;

    if (listCache?.items === items) {
        return listCache;
    }

    const sorted = sortOfflineItems(Object.values(items));
    const byAlbumId = new Map<string, OfflineItem[]>();
    const byArtist = new Map<string, OfflineItem[]>();

    for (const item of sorted) {
        addToGroup(byAlbumId, item.song.albumId || item.key, item);
        addToGroup(byArtist, offlineArtistId(item), item);
        addToGroup(byArtist, item.song.album || '', item);
    }

    const albums = groupOfflineItemsByAlbum(sorted).map((group) => offlineAlbumFromItems(group));
    const artists = groupOfflineItemsByArtist(sorted).map((group) => offlineArtistFromItems(group));

    listCache = {
        albums,
        albumsShuffled: shuffleAlbums(albums),
        artists,
        artistsShuffled: shuffleAlbums(artists),
        byAlbumId,
        byArtist,
        items,
        songs: sorted.map((item) => offlineItemToSong(item)),
    };

    return listCache;
};

export const offlineAlbumList = (): Album[] => offlineLists().albums;

/**
 * Applies the requested sort to the offline album list. There is no server to
 * ask, so the offline fields stand in: RANDOM shuffles (a stable shuffle per
 * index generation, so paged carousels do not reshuffle between pages),
 * RECENTLY_ADDED maps to the download date, RELEASE_DATE to the release year,
 * everything else falls back to the name.
 */
export const sortOfflineAlbums = (
    albums: Album[],
    sortBy: AlbumListSort,
    sortOrder: SortOrder,
): Album[] => {
    if (sortBy === AlbumListSort.RANDOM) {
        return offlineLists().albumsShuffled;
    }

    const dir = sortOrder === SortOrder.DESC ? -1 : 1;
    const copy = [...albums];

    switch (sortBy) {
        case AlbumListSort.RECENTLY_ADDED:
            return copy.sort(
                (a, b) => dir * (Date.parse(b.createdAt ?? '') - Date.parse(a.createdAt ?? '')),
            );
        case AlbumListSort.RELEASE_DATE:
        case AlbumListSort.YEAR:
            return copy.sort((a, b) => dir * ((b.releaseYear ?? 0) - (a.releaseYear ?? 0)));
        default:
            return copy.sort((a, b) => dir * a.name.localeCompare(b.name));
    }
};

/** Fisher-Yates shuffle, computed once per offline index generation. */
const shuffleAlbums = <T>(items: T[]): T[] => {
    const copy = [...items];

    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }

    return copy;
};

export const offlineAlbumArtistList = (): AlbumArtist[] => offlineLists().artists;

/**
 * Same as sortOfflineAlbums but for artists: RANDOM shuffles (stable per index
 * generation), everything else sorts by name - offline artists have no play
 * counts or release data beyond the album covers.
 */
export const sortOfflineArtists = (
    artists: AlbumArtist[],
    sortBy: AlbumArtistListSort,
    sortOrder: SortOrder,
): AlbumArtist[] => {
    if (sortBy === AlbumArtistListSort.RANDOM) {
        return offlineLists().artistsShuffled;
    }

    const dir = sortOrder === SortOrder.DESC ? -1 : 1;

    return [...artists].sort((a, b) => dir * a.name.localeCompare(b.name));
};

export const offlineSongList = (): Song[] => offlineLists().songs;

/** Slices a local list the same way a paged server response would be sliced. */
export const offlinePage = <T>(items: T[], startIndex: number, limit: number) =>
    items.slice(startIndex, startIndex + limit);

const toIdList = (value: unknown): string[] => {
    if (Array.isArray(value)) {
        return value.filter((entry): entry is string => typeof entry === 'string' && entry !== '');
    }

    return typeof value === 'string' && value !== '' ? [value] : [];
};

const searchTermOf = (query: Record<string, any>) =>
    typeof query?.searchTerm === 'string' ? query.searchTerm.trim().toLowerCase() : '';

/**
 * Applies the list filters the server would apply (artist/album/genre ids and
 * the search term) to the offline index. Without this, every filtered list -
 * e.g. the songs tab of an artist - would show the whole library starting at
 * the alphabetically first entry.
 */
const filterOfflineItems = (items: OfflineItem[], query: Record<string, any>): OfflineItem[] => {
    let result = items;

    const albumIds = toIdList(query?.albumIds);
    if (albumIds.length > 0) {
        const wanted = new Set(albumIds.flatMap((id) => [id, safeDecode(id)]));
        result = result.filter(
            (item) =>
                wanted.has(item.song.albumId) ||
                wanted.has(item.key) ||
                (item.song.album ? wanted.has(item.song.album) : false),
        );
    }

    const artistIds = [...toIdList(query?.artistIds), ...toIdList(query?.albumArtistIds)];
    if (artistIds.length > 0) {
        result = result.filter((item) => artistIds.some((id) => matchesArtist(item, id)));
    }

    const genreIds = toIdList(query?.genreIds);
    if (genreIds.length > 0) {
        const wanted = new Set(genreIds);
        // Items downloaded before genres were stored have no genre ids and
        // cannot be attributed to the requested genre.
        result = result.filter((item) =>
            (item.song.genres ?? []).some((genre) => wanted.has(genre.id)),
        );
    }

    const searchTerm = searchTermOf(query);
    if (searchTerm) {
        result = result.filter((item) =>
            [item.song.name, item.song.album, item.song.artistName, item.song.albumArtistName].some(
                (value) => value?.toLowerCase().includes(searchTerm),
            ),
        );
    }

    return result;
};

/**
 * Items for one page of a list view, used when the server is unreachable.
 * The query filters (artistIds, albumIds, genreIds, searchTerm, sort) are
 * applied to the offline index, so filtered pages like an artist's songs
 * only contain that artist's downloads.
 */
export const offlineListPage = (itemType: LibraryItem, query: Record<string, any> = {}) => {
    const limit = Number(query?.limit ?? 100);
    const startIndex = Number(query?.startIndex ?? 0);
    const sortOrder = (query?.sortOrder as SortOrder) ?? SortOrder.ASC;
    let all: (Album | AlbumArtist | Song)[];

    if (itemType === LibraryItem.ALBUM) {
        // Album search matches the album itself, not its tracks, so the item
        // level search term is dropped before grouping.
        const items = filterOfflineItems(
            sortOfflineItems(Object.values(useOfflineStore.getState().items)),
            { ...query, searchTerm: undefined },
        );
        let albums = groupOfflineItemsByAlbum(items).map((group) => offlineAlbumFromItems(group));

        const searchTerm = searchTermOf(query);
        if (searchTerm) {
            albums = albums.filter(
                (album) =>
                    album.name.toLowerCase().includes(searchTerm) ||
                    album.albumArtistName.toLowerCase().includes(searchTerm),
            );
        }

        if (query?.sortBy === AlbumListSort.RANDOM) {
            // Keep the stable shuffle of the index generation instead of
            // reshuffling on every page.
            const wanted = new Set(albums.map((album) => album.id));
            albums = offlineLists().albumsShuffled.filter((album) => wanted.has(album.id));
        } else if (query?.sortBy) {
            albums = sortOfflineAlbums(albums, query.sortBy as AlbumListSort, sortOrder);
        }

        all = albums;
    } else if (itemType === LibraryItem.SONG) {
        let songs = filterOfflineItems(
            sortOfflineItems(Object.values(useOfflineStore.getState().items)),
            query,
        ).map((item) => offlineItemToSong(item));

        if (query?.sortBy) {
            songs = sortSongList(songs, query.sortBy as SongListSort, sortOrder);
        }

        all = songs;
    } else if (itemType === LibraryItem.ALBUM_ARTIST || itemType === LibraryItem.ARTIST) {
        let artists = offlineAlbumArtistList();

        const searchTerm = searchTermOf(query);
        if (searchTerm) {
            artists = artists.filter((artist) => artist.name.toLowerCase().includes(searchTerm));
        }

        if (query?.sortBy === AlbumArtistListSort.RANDOM) {
            const wanted = new Set(artists.map((artist) => artist.id));
            artists = offlineLists().artistsShuffled.filter((artist) => wanted.has(artist.id));
        } else if (query?.sortBy) {
            artists = sortOfflineArtists(artists, query.sortBy as AlbumArtistListSort, sortOrder);
        }

        all = artists;
    } else {
        all = [];
    }

    return limit > 0 ? offlinePage(all, startIndex, limit) : all;
};

export const offlineListCount = (itemType: LibraryItem, query: Record<string, any> = {}) =>
    offlineListPage(itemType, { ...query, limit: -1, startIndex: 0 }).length;
