import { ipcRenderer } from 'electron';

// The renderer must not be able to send on arbitrary IPC channels or detach
// arbitrary listeners: everything reachable here is also reachable by an
// attacker if the renderer is ever compromised via XSS. Only the channels the
// app actually uses through this generic bridge are allowed.
const ALLOWED_SEND_CHANNELS = new Set(['logger-set-level']);

// Listener removal is limited to main -> renderer notification channels.
const isRendererNotificationChannel = (channel: string) => channel.startsWith('renderer-');

const removeAllListeners = (channel: string) => {
    if (isRendererNotificationChannel(channel)) {
        ipcRenderer.removeAllListeners(channel);
    }
};

const send = (channel: string, ...args: any[]) => {
    if (ALLOWED_SEND_CHANNELS.has(channel)) {
        ipcRenderer.send(channel, ...args);
    }
};

const removeListener = (channel: string, listener: (event: any, ...args: any[]) => void) => {
    if (isRendererNotificationChannel(channel)) {
        ipcRenderer.removeListener(channel, listener);
    }
};

export const ipc = {
    removeAllListeners,
    removeListener,
    send,
};

export type Ipc = typeof ipc;
