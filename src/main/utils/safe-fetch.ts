import { net } from 'electron';

import { resolvePublicHttpUrl } from './safe-url';

const MAX_REDIRECTS = 3;

export interface PublicFetchResult {
    contentType: null | string;
    data: Buffer;
}

/**
 * Fetches an http(s) URL with SSRF guards: protocol allowlist, blocked IP
 * literals and DNS-resolved addresses (see safe-url), redirects followed
 * manually so every hop is re-validated, and an optional size cap.
 */
export const fetchPublicHttp = async (
    url: string,
    options: {
        headers?: Record<string, string>;
        maxBytes?: number;
        signal?: AbortSignal;
    } = {},
): Promise<PublicFetchResult> => {
    let current = url;

    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
        const parsed = await resolvePublicHttpUrl(current);
        const response = await net.fetch(parsed.toString(), {
            headers: options.headers,
            redirect: 'manual',
            signal: options.signal,
        });

        if (response.status >= 300 && response.status < 400) {
            const location = response.headers.get('location');

            if (!location) {
                throw new Error('Redirect without Location header');
            }

            current = new URL(location, parsed).toString();
            continue;
        }

        if (!response.ok) {
            throw new Error(`Request failed with HTTP ${response.status}`);
        }

        const data = Buffer.from(await response.arrayBuffer());

        if (options.maxBytes && data.length > options.maxBytes) {
            throw new Error('Response exceeds the size limit');
        }

        return { contentType: response.headers.get('content-type'), data };
    }

    throw new Error('Too many redirects');
};
