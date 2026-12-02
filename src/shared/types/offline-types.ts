export interface OfflineCoverRequest {
    imageUrl: string;
    key: string;
}

export interface OfflineDownloadRequest {
    headers?: Record<string, string>;
    imageUrl?: null | string;
    key: string;
    serverId: string;
    song: OfflineSongMeta;
    songId: string;
    url: string;
}

export interface OfflineItem {
    downloadedAt: string;
    fileName: string;
    imageFileName?: string;
    key: string;
    mimeType: string;
    serverId: string;
    size: number;
    song: OfflineSongMeta;
    songId: string;
}

export interface OfflineProgress {
    error?: string;
    key: string;
    name?: string;
    percent: number;
    received: number;
    status: OfflineProgressStatus;
    total: number;
}

export type OfflineProgressStatus = 'cancelled' | 'done' | 'downloading' | 'error' | 'queued';

export interface OfflineSongMeta {
    album: null | string;
    albumArtistId?: string;
    albumArtistName: string;
    albumId: string;
    artistName: string;
    container: null | string;
    discNumber: number;
    duration: number;
    genres?: { id: string; name: string }[];
    imageId: null | string;
    mbzRecordingId?: null | string;
    name: string;
    releaseYear: null | number;
    serverType: string;
    trackNumber: number;
}

export interface OfflineStatus {
    activeCount: number;
    count: number;
    folder: string;
    paused: boolean;
    queued: number;
    size: number;
}

export const offlineItemKey = (serverId: string, songId: string) => `${serverId}:${songId}`;

export const offlineItemUrl = (key: string) => `feishin://offline/${encodeURIComponent(key)}`;

export const offlineCoverUrl = (key: string) => `feishin://cover/${encodeURIComponent(key)}`;
