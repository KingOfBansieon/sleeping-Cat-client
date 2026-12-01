import { contextBridge, webUtils } from 'electron';

import { autodiscover } from './autodiscover';
import { browser } from './browser';
import { customThemes } from './custom-themes';
import { discordRpc } from './discord-rpc';
import { dlnaPlayer, dlnaPlayerListener } from './dlna-player';
import { ipc } from './ipc';
import { listenbrainz } from './listenbrainz';
import { localSettings } from './local-settings';
import { lyrics } from './lyrics';
import { mpris } from './mpris';
import { mpvPlayer, mpvPlayerListener } from './mpv-player';
import { offline } from './offline';
import { remote } from './remote';
import { utils } from './utils';
import { visualizer } from './visualizer';

// Custom APIs for renderer
const api = {
    autodiscover,
    browser,
    customThemes,
    discordRpc,
    dlnaPlayer,
    dlnaPlayerListener,
    getPathForFile: webUtils.getPathForFile,
    ipc,
    listenbrainz,
    localSettings,
    lyrics,
    mpris,
    mpvPlayer,
    mpvPlayerListener,
    offline,
    remote,
    utils,
    visualizer,
};

export type PreloadApi = typeof api;

// Use `contextBridge` APIs to expose Electron APIs to the renderer. contextIsolation
// is a hard requirement: without it the whole API would be reachable from any script
// running in the page, so refuse to start instead of falling back to window.api.
if (process.contextIsolated) {
    try {
        contextBridge.exposeInMainWorld('api', api);
    } catch (error) {
        console.error(error);
    }
} else {
    throw new Error('contextIsolation must be enabled for the preload API');
}
