import type {
    OfflineCoverRequest,
    OfflineDownloadRequest,
    OfflineItem,
    OfflineProgress,
} from '/@/shared/types/offline-types';

import { createHash } from 'crypto';
import { app, BrowserWindow, dialog, ipcMain, net, shell } from 'electron';
import { createReadStream, promises as fsPromises } from 'fs';
import path from 'path';
import { Readable } from 'stream';

import { store } from '../settings';

import { resolveWithinRoot } from '/@/main/utils/paths';
import { resolvePublicHttpUrl } from '/@/main/utils/safe-url';

const INDEX_FILE = 'index.json';
const PROGRESS_CHANNEL = 'offline-download-progress';

/**
 * Byte progress goes through the IPC bridge, so it has to be rate limited.
 * Without this every 64 KiB chunk becomes an event and a renderer re-render,
 * which makes the app unusable while a large download runs.
 */
const PROGRESS_INTERVAL_MS = 200;

/** Downloads are mostly network bound, a small pool keeps the disk and the UI busy. */
const MAX_CONCURRENT_DOWNLOADS = 3;

/** Covers missing from older downloads are fetched in small batches. */
const COVER_BACKFILL_CONCURRENCY = 4;

/** Upper bound for a downloaded cover image. */
const MAX_COVER_BYTES = 10 * 1024 * 1024;

/** Buffered bytes are written in one call instead of one syscall per chunk. */
const WRITE_BUFFER_BYTES = 1024 * 1024;

interface OfflineIndex {
    items: Record<string, OfflineItem>;
    version: number;
}

const MIME_EXTENSIONS: Record<string, string> = {
    'audio/aac': '.aac',
    'audio/flac': '.flac',
    'audio/mp4': '.m4a',
    'audio/mpeg': '.mp3',
    'audio/ogg': '.ogg',
    'audio/opus': '.opus',
    'audio/wav': '.wav',
    'audio/x-flac': '.flac',
    'audio/x-m4a': '.m4a',
    'audio/x-wav': '.wav',
};

const EXTENSION_MIME: Record<string, string> = {
    '.aac': 'audio/aac',
    '.flac': 'audio/flac',
    '.m4a': 'audio/mp4',
    '.mp3': 'audio/mpeg',
    '.ogg': 'audio/ogg',
    '.opus': 'audio/opus',
    '.wav': 'audio/wav',
};

const queue: OfflineDownloadRequest[] = [];
const running = new Map<string, AbortController>();

/** While paused no new batches are started; running downloads finish. */
let downloadPaused = false;

let processing = false;

const getRoot = (): string => {
    const configured = store.get('offline_folder');

    if (typeof configured === 'string' && configured.length > 0) {
        return configured;
    }

    return path.join(app.getPath('userData'), 'offline');
};

const getIndexPath = () => path.join(getRoot(), INDEX_FILE);

/**
 * File names come from the index file, which the user can point at any folder.
 * Every read, write and delete resolves through resolveWithinRoot (from
 * /@/main/utils/paths) so a prepared index cannot escape the offline root with
 * a ../ fileName. All call sites pass getRoot() as the root.
 */
const resolveOfflinePath = (fileName: string) => resolveWithinRoot(getRoot(), fileName);

/** Keys end up in file names, so only keep characters that are safe on every platform. */
const toFileName = (key: string, extension: string) =>
    `${key.replace(/[^\w.-]/g, '_')}${extension}`;

/** Only headers the download actually needs, nothing the renderer made up. */
const ALLOWED_DOWNLOAD_HEADERS = new Set([
    'accept',
    'authorization',
    'range',
    'x-nd-authorization',
]);

const filterDownloadHeaders = (headers: Record<string, string> | undefined) => {
    const filtered: Record<string, string> = {};

    for (const [key, value] of Object.entries(headers ?? {})) {
        if (ALLOWED_DOWNLOAD_HEADERS.has(key.toLowerCase())) {
            filtered[key] = value;
        }
    }

    return filtered;
};

const normalizeMime = (contentType: null | string, container: null | string): string => {
    const mime = (contentType ?? '').split(';')[0].trim().toLowerCase();

    if (mime.startsWith('audio/')) {
        return mime;
    }

    if (container) {
        const fromContainer = `audio/${container.toLowerCase()}`;

        if (EXTENSION_MIME[extensionFor(fromContainer)]) {
            return fromContainer;
        }
    }

    return 'audio/mpeg';
};

const extensionFor = (mimeType: string): string => MIME_EXTENSIONS[mimeType] ?? '.mp3';

const IMAGE_EXTENSIONS: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
};

const IMAGE_MIME: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
};

const IMAGE_EXTENSION_LIST = ['.jpg', '.png', '.webp'];

/**
 * Cover files are shared: every track of an album points at the same server
 * image, so the file is named after the url and downloaded only once.
 */
const coverFileName = (imageUrl: string, extension: string) =>
    `cover-${createHash('sha1').update(imageUrl).digest('hex').slice(0, 16)}${extension}`;

const coverFileCache = new Map<string, string>();

/**
 * Stores the album cover next to the tracks. Covers are not required, so every
 * failure is swallowed and the track is simply downloaded without artwork.
 */
const downloadCover = async (
    imageUrl: null | string | undefined,
    controller?: AbortController,
): Promise<string | undefined> => {
    if (!imageUrl) {
        return undefined;
    }

    const cached = coverFileCache.get(imageUrl);

    if (cached) {
        return cached;
    }

    for (const extension of IMAGE_EXTENSION_LIST) {
        const fileName = coverFileName(imageUrl, extension);
        const found = await fsPromises
            .access(resolveOfflinePath(fileName))
            .then(() => true)
            .catch(() => false);

        if (found) {
            coverFileCache.set(imageUrl, fileName);

            return fileName;
        }
    }

    try {
        // Renderer-supplied URL: http(s) only, and the host must not resolve to a
        // blocked address (metadata services etc.).
        const target = await resolvePublicHttpUrl(imageUrl);
        const response = await net.fetch(target.toString(), {
            signal: controller?.signal,
        });

        if (!response.ok) {
            return undefined;
        }

        const contentLength = Number(response.headers.get('content-length'));
        if (contentLength > MAX_COVER_BYTES) {
            return undefined;
        }

        const mime = (response.headers.get('content-type') ?? '').split(';')[0].trim();
        const extension = IMAGE_EXTENSIONS[mime];

        if (!extension) {
            return undefined;
        }

        const buffer = Buffer.from(await response.arrayBuffer());

        if (buffer.length === 0 || buffer.length > MAX_COVER_BYTES) {
            return undefined;
        }

        const fileName = coverFileName(imageUrl, extension);
        await fsPromises.writeFile(resolveOfflinePath(fileName), buffer);
        coverFileCache.set(imageUrl, fileName);

        return fileName;
    } catch {
        return undefined;
    }
};

let cachedIndex: null | { index: OfflineIndex; indexPath: string } = null;
let writeChain: Promise<void> = Promise.resolve();

// The download folder can change at runtime, so the index is cached per folder
// and re-read whenever the resolved path no longer matches.
const readIndex = async (): Promise<OfflineIndex> => {
    const indexPath = getIndexPath();

    if (cachedIndex?.indexPath === indexPath) {
        return cachedIndex.index;
    }

    let index: OfflineIndex = { items: {}, version: 1 };

    try {
        const raw = await fsPromises.readFile(indexPath, 'utf8');
        const parsed = JSON.parse(raw) as OfflineIndex;
        index = { items: parsed.items ?? {}, version: parsed.version ?? 1 };
    } catch {
        // Missing or unreadable index: start with an empty library.
    }

    cachedIndex = { index, indexPath };

    return index;
};

// Downloads finish in parallel, so writes are chained instead of racing on the
// same temporary file. The index is stored compact, it is written after every
// finished track.
const writeIndex = (index: OfflineIndex) => {
    const indexPath = getIndexPath();
    cachedIndex = { index, indexPath };

    const write = async () => {
        await fsPromises.mkdir(path.dirname(indexPath), { recursive: true });
        const temp = `${indexPath}.tmp`;
        await fsPromises.writeFile(temp, JSON.stringify(index), 'utf8');
        await fsPromises.rename(temp, indexPath);
    };

    writeChain = writeChain.then(write, write);

    return writeChain;
};

const progressSentAt = new Map<string, number>();

const sendProgress = (payload: OfflineProgress) => {
    BrowserWindow.getAllWindows().forEach((window) => {
        window.webContents.send(PROGRESS_CHANNEL, payload);
    });
};

/**
 * State changes are always sent, a finished or failed download must not wait
 * for the next throttled tick.
 */
const emitProgress = (payload: OfflineProgress) => {
    if (payload.status === 'cancelled' || payload.status === 'done' || payload.status === 'error') {
        progressSentAt.delete(payload.key);
    } else {
        progressSentAt.set(payload.key, Date.now());
    }

    sendProgress(payload);
};

/** Byte progress, limited to one message per track and interval. */
const emitTransferProgress = (payload: OfflineProgress) => {
    const lastSentAt = progressSentAt.get(payload.key) ?? 0;

    if (Date.now() - lastSentAt < PROGRESS_INTERVAL_MS) {
        return;
    }

    emitProgress(payload);
};

const downloadOne = async (request: OfflineDownloadRequest) => {
    const controller = new AbortController();
    const extension = extensionFor(normalizeMime(null, request.song.container));
    const partPath = path.join(getRoot(), `${toFileName(request.key, extension)}.part`);

    running.set(request.key, controller);

    try {
        await fsPromises.mkdir(getRoot(), { recursive: true });
        emitProgress({
            key: request.key,
            name: request.song.name,
            percent: 0,
            received: 0,
            status: 'downloading',
            total: 0,
        });

        // Renderer-supplied URL: http(s) only and the host must not resolve to a
        // blocked address, so the download cannot be aimed at internal metadata
        // endpoints. LAN/loopback music servers stay reachable on purpose.
        const target = await resolvePublicHttpUrl(request.url);
        const response = await net.fetch(target.toString(), {
            headers: filterDownloadHeaders(request.headers),
            signal: controller.signal,
        });

        if (!response.ok || !response.body) {
            throw new Error(`HTTP ${response.status}`);
        }

        const total = Number(response.headers.get('content-length') ?? 0);
        const mimeType = normalizeMime(
            response.headers.get('content-type'),
            request.song.container,
        );
        const fileName = toFileName(request.key, extensionFor(mimeType));
        const targetPath = path.join(getRoot(), fileName);
        const handle = await fsPromises.open(partPath, 'w');
        let buffered: Buffer[] = [];
        let bufferedBytes = 0;
        let received = 0;

        const flush = async () => {
            if (bufferedBytes === 0) {
                return;
            }

            await handle.writev(buffered);
            buffered = [];
            bufferedBytes = 0;
        };

        try {
            for await (const chunk of Readable.fromWeb(response.body as any)) {
                const buffer = chunk as Buffer;
                buffered.push(buffer);
                bufferedBytes += buffer.length;
                received += buffer.length;

                if (bufferedBytes >= WRITE_BUFFER_BYTES) {
                    await flush();
                }

                emitTransferProgress({
                    key: request.key,
                    name: request.song.name,
                    percent: total > 0 ? Math.round((received / total) * 100) : 0,
                    received,
                    status: 'downloading',
                    total,
                });
            }
        } finally {
            await flush().catch(() => undefined);
            await handle.close();
        }

        if (received === 0) {
            throw new Error('Empty response');
        }

        await fsPromises.rename(partPath, targetPath);

        const imageFileName = await downloadCover(request.imageUrl, controller);

        const item: OfflineItem = {
            downloadedAt: new Date().toISOString(),
            fileName,
            imageFileName,
            key: request.key,
            mimeType,
            serverId: request.serverId,
            size: received,
            song: request.song,
            songId: request.songId,
        };

        const index = await readIndex();
        index.items[request.key] = item;
        await writeIndex(index);

        emitProgress({
            key: request.key,
            name: request.song.name,
            percent: 100,
            received,
            status: 'done',
            total: received,
        });
    } catch (error) {
        await fsPromises.rm(partPath, { force: true }).catch(() => undefined);
        const aborted = controller.signal.aborted;
        emitProgress({
            error: error instanceof Error ? error.message : String(error),
            key: request.key,
            name: request.song.name,
            percent: 0,
            received: 0,
            status: aborted ? 'cancelled' : 'error',
            total: 0,
        });
    } finally {
        running.delete(request.key);
    }
};

const processQueue = async () => {
    if (processing) {
        return;
    }

    processing = true;

    try {
        while (queue.length > 0) {
            if (downloadPaused) {
                await new Promise((resolve) => setTimeout(resolve, 500));
                continue;
            }

            const batch = queue.splice(0, MAX_CONCURRENT_DOWNLOADS);
            await Promise.all(batch.map((request) => downloadOne(request)));
        }
    } finally {
        processing = false;
    }
};

/**
 * Serves a downloaded file to the renderer. The `feishin://` scheme is
 * registered as privileged in the main entry, so the audio element may load it
 * while `file://` stays blocked by the CSP.
 */
export const serveOfflineFile = async (key: string, range: null | string): Promise<Response> => {
    const index = await readIndex();
    const item = index.items[key];

    if (!item) {
        return new Response(null, { status: 404, statusText: 'Not Found' });
    }

    const filePath = resolveOfflinePath(item.fileName);
    const mimeType = EXTENSION_MIME[path.extname(item.fileName)] ?? item.mimeType ?? 'audio/mpeg';

    try {
        const stat = await fsPromises.stat(filePath);
        const match = range ? /bytes=(\d*)-(\d*)/.exec(range) : null;

        if (match) {
            const start = match[1] ? Number(match[1]) : 0;
            const end = match[2] ? Number(match[2]) : stat.size - 1;
            const stream = createReadStream(filePath, { end, start });

            return new Response(Readable.toWeb(stream) as ReadableStream, {
                headers: {
                    'Accept-Ranges': 'bytes',
                    'Content-Length': String(end - start + 1),
                    'Content-Range': `bytes ${start}-${end}/${stat.size}`,
                    'Content-Type': mimeType,
                },
                status: 206,
            });
        }

        const stream = createReadStream(filePath);

        return new Response(Readable.toWeb(stream) as ReadableStream, {
            headers: {
                'Accept-Ranges': 'bytes',
                'Content-Length': String(stat.size),
                'Content-Type': mimeType,
            },
            status: 200,
        });
    } catch {
        return new Response(null, { status: 404, statusText: 'Not Found' });
    }
};

/** Serves the cover that was stored with a downloaded track. */
export const serveOfflineCover = async (key: string): Promise<Response> => {
    const index = await readIndex();
    const item = index.items[key];

    if (!item?.imageFileName) {
        return new Response(null, { status: 404, statusText: 'Not Found' });
    }

    const filePath = resolveOfflinePath(item.imageFileName);
    const mimeType = IMAGE_MIME[path.extname(item.imageFileName)] ?? 'image/jpeg';

    try {
        const data = await fsPromises.readFile(filePath);

        return new Response(data, {
            headers: {
                'Cache-Control': 'public, max-age=31536000, immutable',
                'Content-Length': String(data.length),
                'Content-Type': mimeType,
            },
            status: 200,
        });
    } catch {
        return new Response(null, { status: 404, statusText: 'Not Found' });
    }
};

/** Covers are shared by every track of an album, so they survive until unused. */
const removeCoverIfUnused = async (index: OfflineIndex, fileName?: string) => {
    if (!fileName) {
        return;
    }

    const stillUsed = Object.values(index.items).some((entry) => entry.imageFileName === fileName);

    if (stillUsed) {
        return;
    }

    await fsPromises.rm(resolveOfflinePath(fileName), { force: true }).catch(() => undefined);
};

ipcMain.handle('offline-list', async () => {
    const index = await readIndex();

    return Object.values(index.items);
});

ipcMain.handle('offline-status', async () => {
    const index = await readIndex();
    const items = Object.values(index.items);

    return {
        activeCount: running.size,
        count: items.length,
        folder: getRoot(),
        paused: downloadPaused,
        queued: queue.length,
        size: items.reduce((sum, item) => sum + item.size, 0),
    };
});

ipcMain.handle('offline-pause', async () => {
    downloadPaused = true;

    return true;
});

ipcMain.handle('offline-resume', async () => {
    downloadPaused = false;
    void processQueue();

    return true;
});

ipcMain.handle('offline-download', async (_event, requests: OfflineDownloadRequest[]) => {
    const index = await readIndex();
    let queued = 0;

    for (const request of requests) {
        const known = Boolean(index.items[request.key]);
        const pending =
            running.has(request.key) || queue.some((entry) => entry.key === request.key);

        if (known || pending) {
            continue;
        }

        queue.push(request);
        queued += 1;
        emitProgress({
            error: undefined,
            key: request.key,
            name: request.song.name,
            percent: 0,
            received: 0,
            status: 'queued',
            total: 0,
        });
    }

    void processQueue();

    return { queued };
});

ipcMain.handle('offline-cancel', (_event, key: string) => {
    const controller = running.get(key);
    controller?.abort();
    const index = queue.findIndex((entry) => entry.key === key);

    if (index >= 0) {
        const [removed] = queue.splice(index, 1);
        emitProgress({
            key: removed.key,
            name: removed.song.name,
            percent: 0,
            received: 0,
            status: 'cancelled',
            total: 0,
        });
    }

    return true;
});

ipcMain.handle('offline-remove', async (_event, key: string) => {
    const index = await readIndex();
    const item = index.items[key];

    if (!item) {
        return false;
    }

    await fsPromises.rm(resolveOfflinePath(item.fileName), { force: true }).catch(() => undefined);

    delete index.items[key];
    await removeCoverIfUnused(index, item.imageFileName);
    await writeIndex(index);

    return true;
});

/**
 * Downloads covers for tracks that were saved before covers were stored next to
 * them. Called by the renderer when the downloads page opens, so the artwork of
 * older downloads shows up without downloading the tracks again.
 */
ipcMain.handle('offline-fetch-covers', async (_event, requests: OfflineCoverRequest[]) => {
    const index = await readIndex();
    const keysByUrl = new Map<string, string[]>();

    for (const request of requests) {
        const item = index.items[request.key];

        if (!item || item.imageFileName) {
            continue;
        }

        keysByUrl.set(request.imageUrl, [...(keysByUrl.get(request.imageUrl) ?? []), request.key]);
    }

    // One request per distinct cover, every track of the album reuses the file.
    const urls = [...keysByUrl.keys()];
    const covers: (string | undefined)[] = [];

    // A library download can miss many covers, so the backfill runs in small
    // batches instead of opening one request per album at once.
    for (let index = 0; index < urls.length; index += COVER_BACKFILL_CONCURRENCY) {
        const batch = urls.slice(index, index + COVER_BACKFILL_CONCURRENCY);
        covers.push(...(await Promise.all(batch.map((url) => downloadCover(url)))));
    }
    let updated = 0;

    for (const [position, imageFileName] of covers.entries()) {
        if (!imageFileName) {
            continue;
        }

        for (const key of keysByUrl.get(urls[position]) ?? []) {
            const item = index.items[key];

            if (!item) {
                continue;
            }

            index.items[key] = { ...item, imageFileName };
            updated += 1;
        }
    }

    if (updated > 0) {
        await writeIndex(index);
    }

    return updated;
});

ipcMain.handle('offline-clear', async () => {
    const index = await readIndex();
    const files = new Set<string>();

    for (const item of Object.values(index.items)) {
        files.add(item.fileName);

        if (item.imageFileName) {
            files.add(item.imageFileName);
        }
    }

    await Promise.all(
        [...files].map((fileName) =>
            fsPromises.rm(resolveOfflinePath(fileName), { force: true }).catch(() => undefined),
        ),
    );

    coverFileCache.clear();
    index.items = {};
    await writeIndex(index);

    return true;
});

ipcMain.handle('offline-pick-folder', async () => {
    const window = BrowserWindow.getAllWindows()[0];
    const result = await dialog.showOpenDialog(window, {
        defaultPath: getRoot(),
        properties: ['openDirectory', 'createDirectory'],
        title: 'Choose a download folder',
    });

    if (result.canceled || result.filePaths.length === 0) {
        return null;
    }

    store.set('offline_folder', result.filePaths[0]);
    coverFileCache.clear();

    return result.filePaths[0];
});

ipcMain.handle('offline-open-folder', async () => {
    await fsPromises.mkdir(getRoot(), { recursive: true });
    await shell.openPath(getRoot());

    return true;
});

ipcMain.handle('offline-path', async (_event, key: string) => {
    const index = await readIndex();
    const item = index.items[key];

    if (!item) {
        return null;
    }

    try {
        return resolveOfflinePath(item.fileName);
    } catch {
        return null;
    }
});
