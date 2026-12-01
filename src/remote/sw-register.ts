// Service worker registration for the remote SPA. Kept in an external file so
// the CSP can stay at script-src 'self' (no inline scripts).
declare const __APP_VERSION__: string;
declare const __REMOTE_PROD__: string;

if ('serviceWorker' in navigator) {
    const version = encodeURIComponent(__APP_VERSION__);
    const prod = encodeURIComponent(__REMOTE_PROD__);
    navigator.serviceWorker.register(`/worker.js?version=${version}&prod=${prod}`);
}
