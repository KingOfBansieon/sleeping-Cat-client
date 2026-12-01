import { ipcRenderer } from 'electron';

interface ListenBrainzStatus {
    lastError: null | string;
    lastSubmittedAt: null | string;
    pending: number;
    submitted: number;
}

type ListenType = 'playing_now' | 'single';

interface SubmitArgs {
    instanceUrl?: string;
    listen: {
        listened_at?: number;
        track_metadata: {
            additional_info?: Record<string, number | string>;
            artist_name: string;
            release_name?: string;
            track_name: string;
        };
    };
    listenType: ListenType;
    token: string;
}

const submit = (args: SubmitArgs): Promise<{ queued: boolean; reason?: string }> =>
    ipcRenderer.invoke('listenbrainz-submit', args);

const status = (): Promise<ListenBrainzStatus> => ipcRenderer.invoke('listenbrainz-status');

// Triggers an immediate flush of the on-disk listen queue in the main process.
const flush = (): Promise<ListenBrainzStatus> => ipcRenderer.invoke('listenbrainz-flush');

const validateToken = (args: {
    instanceUrl?: string;
    token: string;
}): Promise<{ error?: string; userName: null | string; valid: boolean }> =>
    ipcRenderer.invoke('listenbrainz-validate-token', args);

export const listenbrainz = {
    flush,
    status,
    submit,
    validateToken,
};
