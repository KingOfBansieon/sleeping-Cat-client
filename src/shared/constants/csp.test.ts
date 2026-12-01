import { describe, expect, it } from 'vitest';

import { REMOTE_CSP, RENDERER_CSP_DEV, RENDERER_CSP_PROD } from './csp';

// The privileged feishin:// scheme (offline media, covers, custom font) is used
// from the renderer via <img>/<audio>/CSS *and* via fetch() -> blob URLs, so it
// must be allowed in every directive that can carry it. Regression guard for the
// offline cover images going blank in production.
describe('renderer CSP allows the feishin:// scheme', () => {
    for (const csp of [RENDERER_CSP_PROD, RENDERER_CSP_DEV]) {
        it(`connect-src allows feishin: (${csp === RENDERER_CSP_PROD ? 'prod' : 'dev'})`, () => {
            const connectSrc = csp.match(/connect-src ([^;]+)/)?.[1] ?? '';
            expect(connectSrc).toContain('feishin:');
        });

        it(`img-src allows feishin: (${csp === RENDERER_CSP_PROD ? 'prod' : 'dev'})`, () => {
            const imgSrc = csp.match(/img-src ([^;]+)/)?.[1] ?? '';
            expect(imgSrc).toContain('feishin:');
        });

        it(`media-src allows feishin: (${csp === RENDERER_CSP_PROD ? 'prod' : 'dev'})`, () => {
            const mediaSrc = csp.match(/media-src ([^;]+)/)?.[1] ?? '';
            expect(mediaSrc).toContain('feishin:');
        });

        it(`font-src allows feishin: (${csp === RENDERER_CSP_PROD ? 'prod' : 'dev'})`, () => {
            const fontSrc = csp.match(/font-src ([^;]+)/)?.[1] ?? '';
            expect(fontSrc).toContain('feishin:');
        });
    }

    it('production CSP has no unsafe-inline in script-src', () => {
        const scriptSrc = RENDERER_CSP_PROD.match(/script-src ([^;]+)/)?.[1] ?? '';
        expect(scriptSrc).not.toContain('unsafe-inline');
        expect(scriptSrc).toContain("'self'");
    });

    it('remote CSP keeps script-src self-only', () => {
        const scriptSrc = REMOTE_CSP.match(/script-src ([^;]+)/)?.[1] ?? '';
        expect(scriptSrc).toBe("'self'");
    });
});
