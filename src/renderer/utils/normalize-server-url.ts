import { ServerListItem } from '/@/shared/types/domain-types';

/** Only plain http(s) URLs are valid server/external URLs - never javascript:, data:, file:. */
export const isSafeHttpUrl = (url: null | string | undefined): url is string => {
    if (!url) return false;

    try {
        const parsed = new URL(url);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
};

export const normalizeServerUrl = (url: string) => {
    const trimmed = url.trim();

    if (!isSafeHttpUrl(trimmed)) {
        throw new Error(`Invalid server URL (only http/https allowed): ${trimmed}`);
    }

    // Remove trailing slash
    return trimmed.endsWith('/') ? trimmed.slice(0, -1) : trimmed;
};

export const getServerUrl = (
    server: null | ServerListItem | undefined,
    forceRemoteUrl?: boolean,
): string | undefined => {
    if (!server) {
        return undefined;
    }

    if (!forceRemoteUrl && !server.preferRemoteUrl) {
        return server.url;
    }

    if (!server.remoteUrl) {
        return server.url;
    }

    return server.remoteUrl;
};
