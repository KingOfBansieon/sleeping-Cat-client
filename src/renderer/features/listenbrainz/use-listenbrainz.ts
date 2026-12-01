import isElectron from 'is-electron';
import { createElement, useCallback, useEffect, useRef } from 'react';

import { ListenBrainzListen, submitListen } from './listenbrainz-api';

import { usePlayerEvents } from '/@/renderer/features/player/audio-player/hooks/use-player-events';
import { useAppStore, usePlayerStatus, useSettingsStore } from '/@/renderer/store';
import { logger } from '/@/renderer/utils/logger';
import { QueueSong } from '/@/shared/types/domain-types';
import { PlayerStatus } from '/@/shared/types/types';

// ListenBrainz counts a track as listened at 50% or 4 minutes, whichever comes first.
const LISTEN_PERCENT = 50;
const LISTEN_MAX_SECONDS = 240;

// Progress samples further apart than this are seeks, not listening time.
const MAX_SAMPLE_DELTA_SEC = 5;

interface PendingListen {
    listenedSec: number;
    song: QueueSong;
    startedAtSec: number;
}

/** The axios error carries the request headers, so the token must not reach the log. */
const logSubmissionFailure = (error: unknown) => {
    logger.error('ListenBrainz submission failed', {
        message: error instanceof Error ? error.message : String(error),
    });
};

const buildListen = (song: QueueSong): ListenBrainzListen => {
    const metadata: ListenBrainzListen['track_metadata'] = {
        additional_info: {
            media_player: 'Sleeping Cat',
            submission_client: 'Sleeping Cat',
        },
        artist_name: song.artistName || 'Unknown artist',
        track_name: song.name,
    };

    if (song.album) {
        metadata.release_name = song.album;
    }

    if (song.mbzRecordingId) {
        metadata.additional_info!.recording_mbid = song.mbzRecordingId;
    }

    if (song.duration) {
        metadata.additional_info!.duration_ms = Math.round(song.duration);
    }

    return { track_metadata: metadata };
};

/** QueueSong.duration is in milliseconds, the listen rules are in seconds. */
const requiredListenSeconds = (durationMs: null | number | undefined) => {
    if (!durationMs) {
        return LISTEN_MAX_SECONDS;
    }

    return Math.min((durationMs / 1000) * (LISTEN_PERCENT / 100), LISTEN_MAX_SECONDS);
};

const useListenBrainz = () => {
    const instanceUrl = useSettingsStore((state) => state.playback.listenBrainz.instanceUrl);
    const token = useSettingsStore((state) => state.playback.listenBrainz.token);
    const playerStatus = usePlayerStatus();

    const pendingRef = useRef<null | PendingListen>(null);
    const playingNowSongIdRef = useRef<null | string>(null);
    const lastPositionSecRef = useRef(0);
    const playerStatusRef = useRef(playerStatus);
    playerStatusRef.current = playerStatus;

    // Listens recorded while offline (or with the server down) sit in the main
    // process' on-disk queue. Flush it as soon as connectivity is back - or on
    // the first mount, in case the app started offline and is online by now -
    // so nothing waits for the 60 s retry timer.
    useEffect(() => {
        if (!isElectron() || !window.api?.listenbrainz) {
            return;
        }

        const flushQueue = () => {
            void window.api.listenbrainz.flush().catch(() => undefined);
        };

        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                flushQueue();
            }
        };

        window.addEventListener('online', flushQueue);
        document.addEventListener('visibilitychange', onVisibilityChange);
        flushQueue();

        return () => {
            window.removeEventListener('online', flushQueue);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, []);

    const send = useCallback(
        (song: QueueSong, listenType: 'playing_now' | 'single', listenedAt?: number) => {
            const listen = buildListen(song);

            if (listenedAt !== undefined) {
                listen.listened_at = listenedAt;
            }

            // The main process keeps failed listens on disk and retries them, so a
            // play is not lost when the network or the server is gone.
            const submitInMain = isElectron() && window.api?.listenbrainz;

            if (submitInMain) {
                window.api.listenbrainz
                    .submit({ instanceUrl, listen, listenType, token })
                    .catch(logSubmissionFailure);

                return;
            }

            submitListen({ instanceUrl, listen, listenType, token }).catch(logSubmissionFailure);
        },
        [instanceUrl, token],
    );

    const sendPlayingNow = useCallback(
        (song: QueueSong) => {
            if (playingNowSongIdRef.current === song._uniqueId) {
                return;
            }

            playingNowSongIdRef.current = song._uniqueId;
            send(song, 'playing_now');
        },
        [send],
    );

    const flushPending = useCallback(() => {
        const pending = pendingRef.current;
        pendingRef.current = null;

        if (!pending) {
            return;
        }

        if (pending.listenedSec < requiredListenSeconds(pending.song.duration)) {
            return;
        }

        send(pending.song, 'single', pending.startedAtSec);
    }, [send]);

    usePlayerEvents(
        {
            onCurrentSongChange: ({ song }) => {
                flushPending();

                playingNowSongIdRef.current = null;
                lastPositionSecRef.current = 0;

                if (!song) {
                    pendingRef.current = null;
                    return;
                }

                pendingRef.current = {
                    listenedSec: 0,
                    song,
                    startedAtSec: Math.floor(Date.now() / 1000),
                };

                if (playerStatusRef.current === PlayerStatus.PLAYING) {
                    sendPlayingNow(song);
                }
            },
            onPlayerProgress: ({ timestamp }) => {
                const pending = pendingRef.current;
                const delta = timestamp - lastPositionSecRef.current;
                lastPositionSecRef.current = timestamp;

                if (!pending || playerStatusRef.current !== PlayerStatus.PLAYING) {
                    return;
                }

                if (delta <= 0 || delta > MAX_SAMPLE_DELTA_SEC) {
                    return;
                }

                pending.listenedSec += delta;
            },
            onPlayerStatus: ({ status }) => {
                if (status !== PlayerStatus.PLAYING) {
                    return;
                }

                const song = pendingRef.current?.song;

                if (song) {
                    sendPlayingNow(song);
                }
            },
        },
        [flushPending, sendPlayingNow],
    );
};

const ListenBrainzHookInner = () => {
    useListenBrainz();

    return null;
};

export const ListenBrainzHook = () => {
    const isEnabled = useSettingsStore((state) => state.playback.listenBrainz.enabled);
    const hasToken = useSettingsStore((state) => Boolean(state.playback.listenBrainz.token));
    const privateMode = useAppStore((state) => state.privateMode);

    if (!isEnabled || !hasToken || privateMode) {
        return null;
    }

    return createElement(ListenBrainzHookInner);
};
