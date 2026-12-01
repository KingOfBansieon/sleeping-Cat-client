import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

/**
 * URL guards for every place the main process fetches a renderer- or
 * server-supplied URL. The app talks to LAN music servers, so private and
 * loopback addresses stay allowed; what must never be reachable through these
 * helpers is the cloud metadata endpoint and other link-local/unspecified/
 * multicast targets.
 */

/** Parses `url` and enforces a plain http(s) protocol. */
export const assertHttpUrl = (url: string): URL => {
    const parsed = new URL(url);

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error(`Unsupported protocol: ${parsed.protocol}`);
    }

    return parsed;
};

const isBlockedIpv4 = (ip: string): boolean => {
    const [a, b] = ip.split('.').map(Number);

    return (
        a === 0 || // 0.0.0.0/8, "this network"
        (a === 169 && b === 254) || // link-local, incl. 169.254.169.254 cloud metadata
        a >= 224 // multicast, reserved, broadcast
    );
};

const isBlockedIpv6 = (ip: string): boolean => {
    const lower = ip.toLowerCase();

    // IPv4-mapped address: apply the IPv4 rules to the embedded address.
    if (lower.startsWith('::ffff:')) {
        const v4 = lower.slice(7);
        return isIP(v4) === 4 ? isBlockedIpv4(v4) : false;
    }

    if (lower === '::') return true; // unspecified

    const firstHextet = parseInt(lower.split(':')[0] || '0', 16);
    if (Number.isNaN(firstHextet)) return true;
    if (firstHextet >= 0xfe80 && firstHextet <= 0xfebf) return true; // fe80::/10 link-local
    if (firstHextet >= 0xff00) return true; // ff00::/8 multicast

    return false;
};

export const isBlockedIp = (ip: string): boolean => {
    const version = isIP(ip);

    if (version === 4) return isBlockedIpv4(ip);
    if (version === 6) return isBlockedIpv6(ip);

    return true;
};

/**
 * Validates an http(s) URL and resolves its hostname, rejecting IP literals and
 * hostnames that resolve to blocked addresses (link-local metadata services,
 * unspecified, multicast). DNS rebinding is narrowed to the resolved set.
 */
export const resolvePublicHttpUrl = async (url: string): Promise<URL> => {
    const parsed = assertHttpUrl(url);
    const hostname = parsed.hostname.replace(/^\[|\]$/g, '');

    if (isIP(hostname)) {
        if (isBlockedIp(hostname)) {
            throw new Error(`Blocked IP literal: ${hostname}`);
        }

        return parsed;
    }

    let addresses: { address: string }[];

    try {
        addresses = await lookup(hostname, { all: true });
    } catch {
        throw new Error(`DNS resolution failed: ${hostname}`);
    }

    for (const { address } of addresses) {
        if (isBlockedIp(address)) {
            throw new Error(`Hostname resolves to a blocked address: ${hostname}`);
        }
    }

    return parsed;
};
