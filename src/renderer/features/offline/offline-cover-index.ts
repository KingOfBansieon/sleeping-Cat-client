import type { OfflineItem } from '/@/shared/types/offline-types';

import { useOfflineStore } from '/@/renderer/features/offline/offline-store';
import { offlineCoverUrl } from '/@/shared/types/offline-types';

/**
 * Images are requested by the server image id, not by the offline key, so the
 * downloaded cover is looked up through that id. The map is rebuilt only when
 * the offline index changes, keeping image renders cheap for large libraries.
 */
let cache: null | {
    byImageId: Map<string, string>;
    byImageIdOnly: Map<string, string>;
    items: Record<string, OfflineItem>;
} = null;

const buildIndex = (items: Record<string, OfflineItem>) => {
    const byImageId = new Map<string, string>();
    const byImageIdOnly = new Map<string, string>();

    for (const item of Object.values(items)) {
        const imageId = item.song.imageId;

        // Without a stored cover the server url is still the right answer.
        if (!imageId || !item.imageFileName) {
            continue;
        }

        const scopedKey = `${item.serverId}:${imageId}`;

        if (!byImageId.has(scopedKey)) {
            byImageId.set(scopedKey, item.key);
        }

        if (!byImageIdOnly.has(imageId)) {
            byImageIdOnly.set(imageId, item.key);
        }
    }

    return { byImageId, byImageIdOnly };
};

/**
 * Returns the local cover url for a server image id, or undefined when the
 * image is not part of the offline library.
 */
export const offlineCoverForImageId = (
    serverId: string | undefined,
    imageId: null | string | undefined,
): string | undefined => {
    if (!imageId) {
        return undefined;
    }

    const items = useOfflineStore.getState().items;

    if (!items) {
        return undefined;
    }

    if (cache?.items !== items) {
        cache = { ...buildIndex(items), items };
    }

    const key =
        (serverId ? cache.byImageId.get(`${serverId}:${imageId}`) : undefined) ??
        cache.byImageIdOnly.get(imageId);

    return key ? offlineCoverUrl(key) : undefined;
};
