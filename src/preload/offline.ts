import type {
    OfflineCoverRequest,
    OfflineDownloadRequest,
    OfflineItem,
    OfflineProgress,
    OfflineStatus,
} from '/@/shared/types/offline-types';

import { ipcRenderer } from 'electron';

const list = (): Promise<OfflineItem[]> => ipcRenderer.invoke('offline-list');

const status = (): Promise<OfflineStatus> => ipcRenderer.invoke('offline-status');

const pause = (): Promise<boolean> => ipcRenderer.invoke('offline-pause');

const resume = (): Promise<boolean> => ipcRenderer.invoke('offline-resume');

const download = (requests: OfflineDownloadRequest[]): Promise<{ queued: number }> =>
    ipcRenderer.invoke('offline-download', requests);

const cancel = (key: string): Promise<boolean> => ipcRenderer.invoke('offline-cancel', key);

const fetchCovers = (requests: OfflineCoverRequest[]): Promise<number> =>
    ipcRenderer.invoke('offline-fetch-covers', requests);

const remove = (key: string): Promise<boolean> => ipcRenderer.invoke('offline-remove', key);

const clear = (): Promise<boolean> => ipcRenderer.invoke('offline-clear');

const pickFolder = (): Promise<null | string> => ipcRenderer.invoke('offline-pick-folder');

const openFolder = (): Promise<boolean> => ipcRenderer.invoke('offline-open-folder');

const getPath = (key: string): Promise<null | string> => ipcRenderer.invoke('offline-path', key);

const onProgress = (callback: (progress: OfflineProgress) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, progress: OfflineProgress) =>
        callback(progress);
    ipcRenderer.on('offline-download-progress', handler);

    return () => ipcRenderer.removeListener('offline-download-progress', handler);
};

export const offline = {
    cancel,
    clear,
    download,
    fetchCovers,
    getPath,
    list,
    onProgress,
    openFolder,
    pause,
    pickFolder,
    remove,
    resume,
    status,
};
