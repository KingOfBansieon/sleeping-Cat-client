import type { Playlist, Song } from '/@/shared/types/domain-types';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface OfflinePlaylistSlice {
    actions: {
        savePlaylistDetail: (serverId: string, playlist: Playlist) => void;
        savePlaylistList: (serverId: string, playlists: Playlist[]) => void;
        savePlaylistSongs: (serverId: string, playlistId: string, songs: Song[]) => void;
    };
    cache: Record<string, ServerPlaylistCache>;
}

/**
 * Playlists live on the server, so they are unreachable in offline mode. To keep
 * the playlists pages usable without a server, the last successfully fetched
 * playlists and their songs are cached here (persisted to localStorage) and the
 * playlist queries fall back to this cache when the server is gone. Playback of
 * the cached songs resolves to the local files automatically when they were
 * downloaded.
 */
interface ServerPlaylistCache {
    playlists: Playlist[];
    /** playlistId -> song ids in playlist order */
    songIds: Record<string, string[]>;
    /** songId -> last known song snapshot, used to render playlist contents */
    songs: Record<string, Song>;
    updatedAt: number;
}

const emptyCache = (): ServerPlaylistCache => ({
    playlists: [],
    songIds: {},
    songs: {},
    updatedAt: 0,
});

export const useOfflinePlaylistStore = create<OfflinePlaylistSlice>()(
    persist(
        (set) => ({
            actions: {
                savePlaylistDetail: (serverId, playlist) =>
                    set((state) => {
                        const prev = state.cache[serverId] ?? emptyCache();
                        const playlists = prev.playlists.some((p) => p.id === playlist.id)
                            ? prev.playlists.map((p) => (p.id === playlist.id ? playlist : p))
                            : [...prev.playlists, playlist];

                        return {
                            cache: {
                                ...state.cache,
                                [serverId]: { ...prev, playlists, updatedAt: Date.now() },
                            },
                        };
                    }),
                savePlaylistList: (serverId, playlists) =>
                    set((state) => {
                        const prev = state.cache[serverId] ?? emptyCache();

                        return {
                            cache: {
                                ...state.cache,
                                [serverId]: { ...prev, playlists, updatedAt: Date.now() },
                            },
                        };
                    }),
                savePlaylistSongs: (serverId, playlistId, songs) =>
                    set((state) => {
                        const prev = state.cache[serverId] ?? emptyCache();
                        const songsById = { ...prev.songs };

                        for (const song of songs) {
                            songsById[song.id] = song;
                        }

                        return {
                            cache: {
                                ...state.cache,
                                [serverId]: {
                                    ...prev,
                                    songIds: {
                                        ...prev.songIds,
                                        [playlistId]: songs.map((s) => s.id),
                                    },
                                    songs: songsById,
                                    updatedAt: Date.now(),
                                },
                            },
                        };
                    }),
            },
            cache: {},
        }),
        {
            name: 'sleeping-cat-offline-playlists',
            storage: createJSONStorage(() => localStorage),
            version: 1,
        },
    ),
);

export const cachedPlaylists = (serverId: string): Playlist[] =>
    useOfflinePlaylistStore.getState().cache[serverId]?.playlists ?? [];

export const cachedPlaylist = (serverId: string, playlistId: string): null | Playlist =>
    cachedPlaylists(serverId).find((playlist) => playlist.id === playlistId) ?? null;

export const cachedPlaylistSongs = (serverId: string, playlistId: string): Song[] => {
    const entry = useOfflinePlaylistStore.getState().cache[serverId];

    if (!entry) {
        return [];
    }

    return (entry.songIds[playlistId] ?? [])
        .map((songId) => entry.songs[songId])
        .filter((song): song is Song => Boolean(song));
};
