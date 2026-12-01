import { getItemImageUrl } from '/@/renderer/components/item-image/item-image';
import { useOfflineStore } from '/@/renderer/features/offline/offline-store';
import { LibraryItem } from '/@/shared/types/domain-types';

const countWithCover = () =>
    Object.values(useOfflineStore.getState().items).filter((item) => item.imageFileName).length;

let lastSyncAt = 0;

/**
 * Fetches the album covers of downloaded tracks that have none yet. Meant to run
 * when the server is reachable again, because the cover files come from it.
 * Returns the number of tracks that gained artwork.
 */
export const syncOfflineCovers = async (options?: { force?: boolean }): Promise<number> => {
    if (!options?.force && Date.now() - lastSyncAt < 60 * 1000) {
        return 0;
    }

    lastSyncAt = Date.now();

    const items = Object.values(useOfflineStore.getState().items);
    const requests: { imageUrl: string; key: string }[] = [];

    for (const item of items) {
        if (item.imageFileName || !item.song.imageId) {
            continue;
        }

        const imageUrl = getItemImageUrl({
            id: item.song.imageId,
            itemType: LibraryItem.ALBUM,
            serverId: item.serverId,
            size: 300,
        });

        if (imageUrl) {
            requests.push({ imageUrl, key: item.key });
        }
    }

    if (requests.length === 0) {
        return 0;
    }

    const before = countWithCover();
    await useOfflineStore.getState().actions.fetchCovers(requests);

    return countWithCover() - before;
};
