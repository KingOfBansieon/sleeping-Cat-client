import { app, ipcMain, net, safeStorage } from 'electron';
import { promises as fsPromises } from 'fs';
import path from 'path';

const DEFAULT_INSTANCE = 'https://api.listenbrainz.org';
const QUEUE_FILE = 'listenbrainz-queue.json';
const REQUEST_TIMEOUT_MS = 15000;
const RETRY_INTERVAL_MS = 60 * 1000;

export interface ListenBrainzListen {
    listened_at?: number;
    track_metadata: {
        additional_info?: Record<string, number | string>;
        artist_name: string;
        release_name?: string;
        track_name: string;
    };
}

export interface ListenBrainzStatus {
    lastError: null | string;
    lastSubmittedAt: null | string;
    pending: number;
    submitted: number;
}

interface QueueEntry {
    id: string;
    instanceUrl: string;
    listen: ListenBrainzListen;
    token: string;
}

interface SubmitArgs {
    instanceUrl?: string;
    listen: ListenBrainzListen;
    listenType: 'playing_now' | 'single';
    token: string;
}

let entries: null | QueueEntry[] = null;
let flushing = false;
let retryTimer: null | ReturnType<typeof setInterval> = null;
let writeChain: Promise<void> = Promise.resolve();
let lastError: null | string = null;
let lastSubmittedAt: null | string = null;
let submitted = 0;

const queuePath = () => path.join(app.getPath('userData'), QUEUE_FILE);

const normalizeInstance = (instanceUrl?: string) => {
    const trimmed = (instanceUrl ?? '').trim();

    return (trimmed || DEFAULT_INSTANCE).replace(/\/+$/, '');
};

/**
 * The token is sent to the instance, so only https hosts are allowed. Plain http
 * stays possible for a self hosted instance on the loopback interface.
 */
const assertAllowedInstance = (instanceUrl?: string) => {
    const base = normalizeInstance(instanceUrl);
    const parsed = new URL(base);

    if (parsed.protocol === 'https:') {
        return base;
    }

    const loopback = ['127.0.0.1', '::1', '[::1]', 'localhost'].includes(
        parsed.hostname.toLowerCase(),
    );

    if (parsed.protocol === 'http:' && loopback) {
        return base;
    }

    throw new Error('The ListenBrainz instance must use https');
};

/**
 * The queue holds the ListenBrainz token, so it is written encrypted with the
 * OS keychain when possible and never in plain text. Older plain text files are
 * still read once and re-encrypted on the next save.
 */
const ENCRYPTED_PREFIX = 'enc:v1:';

const load = async (): Promise<QueueEntry[]> => {
    if (entries) {
        return entries;
    }

    try {
        const raw = await fsPromises.readFile(queuePath(), 'utf8');
        const payload = raw.startsWith(ENCRYPTED_PREFIX)
            ? safeStorage.isEncryptionAvailable()
                ? safeStorage.decryptString(
                      Buffer.from(raw.slice(ENCRYPTED_PREFIX.length), 'base64'),
                  )
                : ''
            : raw;
        const parsed = JSON.parse(payload) as { entries?: QueueEntry[] };
        entries = Array.isArray(parsed.entries) ? parsed.entries : [];
    } catch {
        entries = [];
    }

    return entries;
};

/**
 * Listens that could not be delivered are kept on disk, so a play that happened
 * while the server or the network was gone still reaches the profile later.
 */
const save = async () => {
    const queue = await load();
    const payload = safeStorage.isEncryptionAvailable()
        ? ENCRYPTED_PREFIX +
          safeStorage.encryptString(JSON.stringify({ entries: queue })).toString('base64')
        : JSON.stringify({ entries: queue });

    const write = async () => {
        await fsPromises.mkdir(path.dirname(queuePath()), { recursive: true });
        const temp = `${queuePath()}.tmp`;
        await fsPromises.writeFile(temp, payload, 'utf8');
        await fsPromises.chmod(temp, 0o600).catch(() => undefined);
        await fsPromises.rename(temp, queuePath());
    };

    writeChain = writeChain.then(write, write);

    return writeChain;
};

/** The API answers with a JSON error, keeping it makes a stuck queue diagnosable. */
class ListenBrainzRequestError extends Error {
    status: number;

    constructor(status: number, body: string) {
        super(`HTTP ${status}${body ? `: ${body.slice(0, 200)}` : ''}`);
        this.name = 'ListenBrainzRequestError';
        this.status = status;
    }
}

/**
 * A rejected payload stays rejected, so it must not block the listens behind it.
 * Rate limits and server errors are worth another try.
 */
const isRetryable = (error: unknown) => {
    if (!(error instanceof ListenBrainzRequestError)) {
        return true;
    }

    return error.status === 429 || error.status >= 500;
};

const post = async (entry: QueueEntry, listenType: 'playing_now' | 'single') => {
    const response = await net.fetch(`${entry.instanceUrl}/1/submit-listens`, {
        body: JSON.stringify({ listen_type: listenType, payload: [entry.listen] }),
        headers: {
            Authorization: `Token ${entry.token}`,
            'Content-Type': 'application/json',
        },
        method: 'POST',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
        const body = await response.text().catch(() => '');

        throw new ListenBrainzRequestError(response.status, body);
    }

    return response;
};

const scheduleRetry = () => {
    if (retryTimer) {
        return;
    }

    retryTimer = setInterval(() => {
        void flush();
    }, RETRY_INTERVAL_MS);
};

const flush = async () => {
    const queue = await load();

    if (flushing || queue.length === 0) {
        return;
    }

    flushing = true;

    try {
        while (queue.length > 0) {
            const entry = queue[0];

            try {
                await post(entry, 'single');
            } catch (error) {
                lastError = error instanceof Error ? error.message : String(error);

                if (isRetryable(error)) {
                    return;
                }

                // The server will never take this payload, so it must not keep the
                // listens behind it on disk forever.
                queue.shift();
                await save();
                continue;
            }

            queue.shift();
            submitted += 1;
            lastError = null;
            lastSubmittedAt = new Date().toISOString();
            await save();
        }
    } finally {
        flushing = false;
    }
};

const submit = async (args: SubmitArgs) => {
    const entry: QueueEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        instanceUrl: assertAllowedInstance(args.instanceUrl),
        listen: args.listen,
        token: args.token,
    };

    if (!entry.token) {
        return { queued: false, reason: 'missing-token' };
    }

    try {
        await post(entry, args.listenType);

        if (args.listenType === 'single') {
            submitted += 1;
            lastError = null;
            lastSubmittedAt = new Date().toISOString();
        }

        return { queued: false };
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        lastError = message;

        // "Playing now" is only useful right away, finished listens are kept.
        if (args.listenType === 'playing_now') {
            return { queued: false, reason: message };
        }

        if (!isRetryable(error)) {
            return { queued: false, reason: message };
        }

        const queue = await load();
        queue.push(entry);
        await save();
        scheduleRetry();

        return { queued: true, reason: message };
    }
};

const validateToken = async (args: { instanceUrl?: string; token: string }) => {
    const baseUrl = assertAllowedInstance(args.instanceUrl);

    try {
        const response = await net.fetch(`${baseUrl}/1/validate-token`, {
            headers: { Authorization: `Token ${args.token}` },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });

        if (!response.ok) {
            return { userName: null, valid: false };
        }

        const body = (await response.json()) as { user_name?: string; valid?: boolean };

        return { userName: body.user_name ?? null, valid: Boolean(body.valid) };
    } catch (error) {
        return {
            error: error instanceof Error ? error.message : String(error),
            userName: null,
            valid: false,
        };
    }
};

export const startListenBrainzQueue = async () => {
    const queue = await load();

    if (queue.length > 0) {
        scheduleRetry();
        void flush();
    }
};

ipcMain.handle('listenbrainz-submit', async (_event, args: SubmitArgs) => submit(args));

const status = async (): Promise<ListenBrainzStatus> => {
    const queue = await load();

    return {
        lastError,
        lastSubmittedAt,
        pending: queue.length,
        submitted,
    };
};

ipcMain.handle('listenbrainz-status', () => status());

// Lets the renderer trigger an immediate flush, e.g. when the network comes
// back after offline playback - queued listens then go out at once instead of
// waiting for the next retry tick.
ipcMain.handle('listenbrainz-flush', async (): Promise<ListenBrainzStatus> => {
    await flush();

    return status();
});

ipcMain.handle(
    'listenbrainz-validate-token',
    async (_event, args: { instanceUrl?: string; token: string }) => validateToken(args),
);

void startListenBrainzQueue();
