/**
 * The API client has no request timeout, so a server that is gone makes every
 * list request wait until the socket gives up. A failed request is remembered
 * for a short while, and the offline copies are used without asking again.
 */
const COOLDOWN_MS = 30 * 1000;

let unreachableUntil = 0;
let forcedOffline = false;

/** The offline switch in the settings forces offline behaviour even with a server. */
export const setForcedOffline = (value: boolean) => {
    forcedOffline = value;
};

export const isForcedOffline = () => forcedOffline;

export const isServerUnreachable = () => forcedOffline || Date.now() < unreachableUntil;

export const markServerUnreachable = () => {
    unreachableUntil = Date.now() + COOLDOWN_MS;
};

export const markServerReachable = () => {
    unreachableUntil = 0;
};
