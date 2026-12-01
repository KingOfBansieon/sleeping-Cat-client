import axios from 'axios';

export const DEFAULT_LISTENBRAINZ_INSTANCE = 'https://api.listenbrainz.org';

export interface ListenBrainzListen {
    listened_at?: number;
    track_metadata: ListenBrainzTrackMetadata;
}

export type ListenBrainzListenType = 'playing_now' | 'single';

export interface ListenBrainzTrackMetadata {
    additional_info?: Record<string, number | string>;
    artist_name: string;
    release_name?: string;
    track_name: string;
}

/**
 * Submits one listen to a ListenBrainz compatible instance.
 * `playing_now` carries no listened_at, `single` requires the unix timestamp the track started.
 */
export const submitListen = async (args: {
    instanceUrl: string;
    listen: ListenBrainzListen;
    listenType: ListenBrainzListenType;
    token: string;
}): Promise<void> => {
    const trimmedInstance = args.instanceUrl.trim();
    const baseUrl = (trimmedInstance || DEFAULT_LISTENBRAINZ_INSTANCE).replace(/\/+$/, '');

    await axios.post(
        `${baseUrl}/1/submit-listens`,
        {
            listen_type: args.listenType,
            payload: [args.listen],
        },
        {
            headers: {
                Authorization: `Token ${args.token}`,
                'Content-Type': 'application/json',
            },
            timeout: 15000,
        },
    );
};
