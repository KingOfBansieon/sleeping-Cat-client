import type {
    OfflineCoverRequest,
    OfflineDownloadRequest,
    OfflineItem,
    OfflineProgress,
    OfflineStatus,
} from '/@/shared/types/offline-types';

import isElectron from 'is-electron';
import { create } from 'zustand';

import i18n from '/@/i18n/i18n';
import { toast } from '/@/shared/components/toast/toast';

const offlineApi = isElectron() ? window.api.offline : null;

export type OfflineSlice = {
    actions: {
        cancel: (key: string) => Promise<void>;
        clear: () => Promise<void>;
        download: (requests: OfflineDownloadRequest[]) => Promise<number>;
        /** Backfills artwork for downloads that were saved without a cover. */
        fetchCovers: (requests: OfflineCoverRequest[]) => Promise<number>;
        load: () => void;
        openFolder: () => Promise<void>;
        pause: () => Promise<void>;
        pickFolder: () => Promise<void>;
        refresh: () => Promise<void>;
        remove: (key: string) => Promise<void>;
        resume: () => Promise<void>;
    };
    items: Record<string, OfflineItem>;
    progress: Record<string, OfflineProgress>;
    ready: boolean;
    status: null | OfflineStatus;
};

let subscribed = false;
let refreshTimeout: null | ReturnType<typeof setTimeout> = null;

const REFRESH_DEBOUNCE_MS = 400;

/**
 * A finished track triggers a full reload of the index. A library download
 * finishes hundreds of tracks, so the reload is coalesced instead of running
 * once per track.
 */
const scheduleRefresh = (refresh: () => void) => {
    if (refreshTimeout) {
        return;
    }

    refreshTimeout = setTimeout(() => {
        refreshTimeout = null;
        refresh();
    }, REFRESH_DEBOUNCE_MS);
};

export const useOfflineStore = create<OfflineSlice>()((set, get) => ({
    actions: {
        cancel: async (key) => {
            await offlineApi?.cancel(key);
            set((state) => {
                const progress = { ...state.progress };
                delete progress[key];

                return { progress };
            });
        },
        clear: async () => {
            await offlineApi?.clear();
            await get().actions.refresh();
        },
        download: async (requests) => {
            if (!offlineApi || requests.length === 0) {
                return 0;
            }

            const result = await offlineApi.download(requests);
            await get().actions.refresh();

            return result.queued;
        },
        fetchCovers: async (requests) => {
            if (!offlineApi || requests.length === 0) {
                return 0;
            }

            const updated = await offlineApi.fetchCovers(requests);

            if (updated > 0) {
                await get().actions.refresh();
            }

            return updated;
        },
        load: () => {
            if (!offlineApi || subscribed) {
                return;
            }

            subscribed = true;

            offlineApi.onProgress((progress) => {
                set((state) => {
                    const next = { ...state.progress, [progress.key]: progress };

                    if (progress.status === 'cancelled' || progress.status === 'error') {
                        delete next[progress.key];
                    }

                    return { progress: next };
                });

                if (progress.status === 'done') {
                    // No toast per finished track: the progress list and the
                    // sidebar badge already show the state, and a large download
                    // would otherwise stack dozens of popups.
                    scheduleRefresh(() => void get().actions.refresh());
                }

                if (progress.status === 'error') {
                    toast.error({
                        message: i18n.t('offline.failed', {
                            name: progress.name ?? '',
                        }),
                        title: i18n.t('offline.title'),
                    });
                }
            });

            void get().actions.refresh();
        },
        openFolder: async () => {
            await offlineApi?.openFolder();
        },
        pause: async () => {
            await offlineApi?.pause();
            await get().actions.refresh();
        },
        pickFolder: async () => {
            await offlineApi?.pickFolder();
            await get().actions.refresh();
        },
        refresh: async () => {
            if (!offlineApi) {
                set({ ready: true });

                return;
            }

            const [items, status] = await Promise.all([offlineApi.list(), offlineApi.status()]);
            const byKey = items.reduce<Record<string, OfflineItem>>((result, item) => {
                result[item.key] = item;

                return result;
            }, {});

            set({ items: byKey, ready: true, status });
        },
        remove: async (key) => {
            await offlineApi?.remove(key);
            await get().actions.refresh();
        },
        resume: async () => {
            await offlineApi?.resume();
            await get().actions.refresh();
        },
    },
    items: {},
    progress: {},
    ready: false,
    status: null,
}));

export const useOfflineItem = (serverId?: string, songId?: string) =>
    useOfflineStore((state) =>
        serverId && songId ? state.items[`${serverId}:${songId}`] : undefined,
    );
