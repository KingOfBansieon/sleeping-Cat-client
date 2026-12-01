import { describe, expect, it } from 'vitest';

import { assertHttpUrl, isBlockedIp, resolvePublicHttpUrl } from './safe-url';

describe('assertHttpUrl', () => {
    it('accepts http and https', () => {
        expect(assertHttpUrl('http://192.168.1.10:4533').protocol).toBe('http:');
        expect(assertHttpUrl('https://music.example.com').protocol).toBe('https:');
    });

    it('rejects non-http protocols', () => {
        expect(() => assertHttpUrl('file:///etc/passwd')).toThrow();
        expect(() => assertHttpUrl('javascript:alert(1)')).toThrow();
        expect(() => assertHttpUrl('feishin://offline/x')).toThrow();
        expect(() => assertHttpUrl('gopher://x')).toThrow();
    });
});

describe('isBlockedIp', () => {
    it('blocks the cloud metadata endpoint and link-local/unspecified/multicast', () => {
        expect(isBlockedIp('169.254.169.254')).toBe(true);
        expect(isBlockedIp('169.254.0.1')).toBe(true);
        expect(isBlockedIp('0.0.0.0')).toBe(true);
        expect(isBlockedIp('0.1.2.3')).toBe(true);
        expect(isBlockedIp('224.0.0.1')).toBe(true);
        expect(isBlockedIp('255.255.255.255')).toBe(true);
        expect(isBlockedIp('fe80::1')).toBe(true);
        expect(isBlockedIp('::')).toBe(true);
        expect(isBlockedIp('ff02::1')).toBe(true);
        expect(isBlockedIp('::ffff:169.254.169.254')).toBe(true);
    });

    it('allows loopback and private LAN addresses (music servers live there)', () => {
        expect(isBlockedIp('127.0.0.1')).toBe(false);
        expect(isBlockedIp('::1')).toBe(false);
        expect(isBlockedIp('192.168.1.10')).toBe(false);
        expect(isBlockedIp('10.0.0.5')).toBe(false);
        expect(isBlockedIp('172.16.0.1')).toBe(false);
        expect(isBlockedIp('8.8.8.8')).toBe(false);
    });
});

describe('resolvePublicHttpUrl', () => {
    it('rejects blocked IP literals without DNS', async () => {
        await expect(
            resolvePublicHttpUrl('http://169.254.169.254/latest/meta-data'),
        ).rejects.toThrow(/Blocked IP literal/);
        await expect(resolvePublicHttpUrl('http://[fe80::1]/')).rejects.toThrow();
        await expect(resolvePublicHttpUrl('http://0.0.0.0:8080/')).rejects.toThrow();
    });

    it('rejects non-http protocols', async () => {
        await expect(resolvePublicHttpUrl('file:///etc/passwd')).rejects.toThrow();
    });

    it('resolves localhost to loopback and allows it', async () => {
        const parsed = await resolvePublicHttpUrl('http://localhost:4533/rest/ping');
        expect(parsed.hostname).toBe('localhost');
    });

    it('rejects hostnames that resolve to blocked addresses', async () => {
        // metadata.google.internal resolves to 169.254.169.254 where DNS is available
        await expect(resolvePublicHttpUrl('http://metadata.google.internal/')).rejects.toThrow();
    });
});
