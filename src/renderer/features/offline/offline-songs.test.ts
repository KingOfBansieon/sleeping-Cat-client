import type { OfflineItem, OfflineSongMeta } from '/@/shared/types/offline-types';

import { beforeEach, describe, expect, it, vi } from 'vitest';

// The store and the image url builder pull in the whole renderer (i18n, api,
// window), so they are replaced; the offline list logic under test only needs
// the items record.
const state = vi.hoisted(() => ({ items: {} as Record<string, OfflineItem> }));

vi.mock('/@/renderer/components/item-image/item-image', () => ({
    getItemImageUrl: () => null,
}));

vi.mock('/@/renderer/features/offline/offline-store', () => ({
    useOfflineStore: {
        getState: () => ({ items: state.items }),
    },
}));

import {
    offlineItemsForArtist,
    offlineListCount,
    offlineListPage,
    offlineSongsForItemType,
} from './offline-songs';

import { LibraryItem, ServerType } from '/@/shared/types/domain-types';

const makeItem = (args: {
    album: string;
    albumArtistId?: string;
    albumArtistName: string;
    albumId: string;
    artistName?: string;
    genres?: { id: string; name: string }[];
    name: string;
    songId: string;
    trackNumber: number;
}): OfflineItem => {
    const song: OfflineSongMeta = {
        album: args.album,
        albumArtistId: args.albumArtistId,
        albumArtistName: args.albumArtistName,
        albumId: args.albumId,
        artistName: args.artistName ?? args.albumArtistName,
        container: 'flac',
        discNumber: 1,
        duration: 100,
        genres: args.genres,
        imageId: null,
        name: args.name,
        releaseYear: 2020,
        serverType: ServerType.NAVIDROME,
        trackNumber: args.trackNumber,
    };

    return {
        downloadedAt: '2026-01-01T00:00:00.000Z',
        fileName: `${args.songId}.flac`,
        key: `server:${args.songId}`,
        mimeType: 'audio/flac',
        serverId: 'server',
        size: 1000,
        song,
        songId: args.songId,
    };
};

beforeEach(() => {
    state.items = {
        'server:s1': makeItem({
            album: '0',
            albumArtistId: 'art-lowroar',
            albumArtistName: 'Low Roar',
            albumId: 'alb-0',
            name: 'A',
            songId: 's1',
            trackNumber: 1,
        }),
        'server:s2': makeItem({
            album: '0',
            albumArtistId: 'art-lowroar',
            albumArtistName: 'Low Roar',
            albumId: 'alb-0',
            name: 'B',
            songId: 's2',
            trackNumber: 2,
        }),
        'server:s3': makeItem({
            album: 'BABYMETAL',
            albumArtistId: 'art-babymetal',
            albumArtistName: 'BABYMETAL',
            albumId: 'alb-bm',
            genres: [{ id: 'g-metal', name: 'Metal' }],
            name: 'KARATE',
            songId: 's3',
            trackNumber: 1,
        }),
        'server:s4': makeItem({
            album: 'YOKU',
            albumArtistId: undefined,
            albumArtistName: 'Die Ärzte',
            albumId: 'alb-aerzte',
            name: 'Schrei nach Liebe',
            songId: 's4',
            trackNumber: 1,
        }),
    };
});

describe('offlineItemsForArtist', () => {
    it('matches by album artist id', () => {
        const items = offlineItemsForArtist('art-babymetal');
        expect(items.map((item) => item.songId)).toEqual(['s3']);
    });

    it('matches by artist name, including the URL-encoded form', () => {
        expect(offlineItemsForArtist('BABYMETAL').map((item) => item.songId)).toEqual(['s3']);
        expect(offlineItemsForArtist('Die%20%C3%84rzte').map((item) => item.songId)).toEqual([
            's4',
        ]);
    });
});

describe('offlineSongsForItemType', () => {
    it('returns only the requested artist, not the alphabetically first one', () => {
        const songs = offlineSongsForItemType(LibraryItem.ALBUM_ARTIST, ['art-babymetal']);
        expect(songs.map((song) => song.id)).toEqual(['s3']);
    });

    it('carries the artist on the song so links and filters work offline', () => {
        const [song] = offlineSongsForItemType(LibraryItem.ALBUM_ARTIST, ['art-lowroar']);
        expect(song.albumArtists[0]?.id).toBe('art-lowroar');
        expect(song.albumArtists[0]?.name).toBe('Low Roar');
        expect(song.artists[0]?.name).toBe('Low Roar');
    });
});

describe('offlineListPage / offlineListCount with filters', () => {
    it('filters the song list by artistIds', () => {
        const page = offlineListPage(LibraryItem.SONG, {
            artistIds: ['art-babymetal'],
            limit: -1,
        }) as any[];
        expect(page.map((song) => song.id)).toEqual(['s3']);
        expect(offlineListCount(LibraryItem.SONG, { artistIds: ['art-babymetal'] })).toBe(1);
    });

    it('filters the song list by albumIds', () => {
        const page = offlineListPage(LibraryItem.SONG, { albumIds: ['alb-0'], limit: -1 }) as any[];
        expect(page.map((song) => song.id).sort()).toEqual(['s1', 's2']);
    });

    it('filters the song list by genreIds when genres were stored', () => {
        const page = offlineListPage(LibraryItem.SONG, {
            genreIds: ['g-metal'],
            limit: -1,
        }) as any[];
        expect(page.map((song) => song.id)).toEqual(['s3']);
    });

    it('filters the song list by searchTerm', () => {
        const page = offlineListPage(LibraryItem.SONG, {
            limit: -1,
            searchTerm: 'karate',
        }) as any[];
        expect(page.map((song) => song.id)).toEqual(['s3']);
    });

    it('filters the album list by artistIds (discography)', () => {
        const page = offlineListPage(LibraryItem.ALBUM, {
            artistIds: ['art-lowroar'],
            limit: -1,
        }) as any[];
        expect(page.map((album) => album.id)).toEqual(['alb-0']);
        expect(page[0].albumArtists[0]?.id).toBe('art-lowroar');
    });

    it('returns the whole list when no filter is given and pages it', () => {
        expect(offlineListCount(LibraryItem.SONG)).toBe(4);
        const firstPage = offlineListPage(LibraryItem.SONG, { limit: 2, startIndex: 0 }) as any[];
        const secondPage = offlineListPage(LibraryItem.SONG, { limit: 2, startIndex: 2 }) as any[];
        expect(firstPage).toHaveLength(2);
        expect(secondPage).toHaveLength(2);
        expect([...firstPage, ...secondPage].map((song) => song.id).sort()).toEqual([
            's1',
            's2',
            's3',
            's4',
        ]);
    });
});
