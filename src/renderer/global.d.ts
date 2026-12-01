declare global {
    interface Window {
        LEGACY_AUTHENTICATION?: boolean | string;
        REMOTE_URL?: string;
        SERVER_LOCK?: boolean | string;
        SERVER_NAME?: string;
        SERVER_TYPE?: string;
        SERVER_URL?: string;
    }
}

export {};
