/**
 * Content-Security-Policies, single source of truth.
 *
 * - RENDERER_CSP_PROD goes into the <meta> tag of src/renderer/index.html (injected by
 *   ViteEjsPlugin in electron.vite.config.ts) and covers the production build, which is
 *   loaded via file:// where response headers never arrive.
 * - RENDERER_CSP_DEV is set as a response header in src/main/index.ts for the dev server
 *   URL only; it keeps 'unsafe-inline' because the Vite React preamble is an inline script.
 * - REMOTE_CSP is set as a response header by the remote-control server and mirrored in
 *   the <meta> tag of src/remote/index.html.
 */
const RENDERER_CSP_SHARED =
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' feishin: data: blob: http: https:; " +
    "media-src 'self' feishin: data: blob: http: https:; " +
    "font-src 'self' feishin: data:; " +
    "connect-src 'self' http: https: ws: wss: blob:; " +
    "worker-src 'self' blob:; " +
    "object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; " +
    "default-src 'self'";

export const RENDERER_CSP_PROD = `script-src 'self' 'wasm-unsafe-eval'; ${RENDERER_CSP_SHARED}`;

export const RENDERER_CSP_DEV = `script-src 'self' 'wasm-unsafe-eval' 'unsafe-inline'; ${RENDERER_CSP_SHARED}`;

export const REMOTE_CSP =
    "default-src 'self'; " +
    "script-src 'self'; " +
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: blob: http: https:; " +
    "media-src 'self' blob: data:; " +
    "connect-src 'self' ws: wss: http: https:; " +
    "font-src 'self' data:; " +
    "manifest-src 'self'; worker-src 'self'; " +
    "object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";
