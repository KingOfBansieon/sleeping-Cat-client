import { useSyncExternalStore } from 'react';

/**
 * The API client has no request timeout, so a server that is gone makes every
 * list request wait until the socket gives up. A failed request is remembered
 * for a short while, and the offline copies are used without asking again.
 */
const COOLDOWN_MS = 30 * 1000;

let unreachableUntil = 0;
let forcedOffline = false;

const listeners = new Set<() => void>();

const notify = () => {
    for (const listener of listeners) {
        listener();
    }
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};

/** Reactive view of isServerUnreachable() for components (e.g. the home page). */
export const useServerReachable = () =>
    useSyncExternalStore(subscribe, () => !isServerUnreachable());

/** The offline switch in the settings forces offline behaviour even with a server. */
export const setForcedOffline = (value: boolean) => {
    forcedOffline = value;
    notify();
};

export const isForcedOffline = () => forcedOffline;

export const isServerUnreachable = () => forcedOffline || Date.now() < unreachableUntil;

export const markServerUnreachable = () => {
    unreachableUntil = Date.now() + COOLDOWN_MS;
    notify();
};

export const markServerReachable = () => {
    unreachableUntil = 0;
    notify();
};
