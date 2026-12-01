import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { formatBytes } from '/@/renderer/features/offline/format-bytes';
import { useOfflineStore } from '/@/renderer/features/offline/offline-store';
import { syncOfflineCovers } from '/@/renderer/features/offline/offline-sync';
import {
    SettingOption,
    SettingsSection,
} from '/@/renderer/features/settings/components/settings-section';
import { useSettingsStore, useSettingsStoreActions } from '/@/renderer/store/settings.store';
import { Button } from '/@/shared/components/button/button';
import { Group } from '/@/shared/components/group/group';
import { Progress } from '/@/shared/components/progress/progress';
import { Stack } from '/@/shared/components/stack/stack';
import { Switch } from '/@/shared/components/switch/switch';
import { Text } from '/@/shared/components/text/text';
import { toast } from '/@/shared/components/toast/toast';

export const OfflineSettings = memo(() => {
    const { t } = useTranslation();
    const status = useOfflineStore((state) => state.status);
    const progress = useOfflineStore((state) => state.progress);
    const items = useOfflineStore((state) => state.items);
    const actions = useOfflineStore((state) => state.actions);
    const offlineMode = useSettingsStore((state) => state.general.offlineMode);
    const { setSettings } = useSettingsStoreActions();
    const [syncing, setSyncing] = useState(false);

    const handleSync = async () => {
        setSyncing(true);

        try {
            const updated = await syncOfflineCovers({ force: true });

            if (updated > 0) {
                toast.success({
                    message: t('offline.syncCoversDone', { count: updated }),
                    title: t('offline.title'),
                });
            } else {
                toast.show({
                    message: t('offline.syncCoversNone'),
                    title: t('offline.title'),
                });
            }
        } catch (error) {
            toast.error({
                message: error instanceof Error ? error.message : String(error),
                title: t('offline.title'),
            });
        } finally {
            setSyncing(false);
        }
    };

    const pendingEntries = Object.values(progress).filter(
        (entry) => entry.status === 'downloading' || entry.status === 'queued',
    );
    const doneCount = Object.keys(items).length;
    const totalCount = doneCount + pendingEntries.length;
    const overallPercent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

    const offlineOptions: SettingOption[] = [
        {
            control: (
                <Switch
                    aria-label={t('offline.mode')}
                    defaultChecked={offlineMode}
                    onChange={(e) => {
                        setSettings({
                            general: {
                                offlineMode: e.currentTarget.checked,
                            },
                        });
                    }}
                />
            ),
            description: t('offline.mode_description'),
            title: t('offline.mode'),
        },
        {
            control: (
                <Button
                    loading={syncing}
                    onClick={() => void handleSync()}
                    size="compact-sm"
                    variant="subtle"
                >
                    {t('offline.syncCovers')}
                </Button>
            ),
            description: t('offline.syncCovers_description'),
            title: t('offline.syncCovers'),
        },
        {
            control: (
                <Stack gap="xs" w="100%">
                    <Group gap="sm" justify="space-between" wrap="nowrap">
                        <Progress
                            radius="xl"
                            size="md"
                            style={{ flex: 1 }}
                            value={overallPercent}
                        />
                        <Text isMuted size="sm">
                            {t('offline.progressValue', { done: doneCount, total: totalCount })}
                        </Text>
                    </Group>
                    {pendingEntries.length > 0 && (
                        <Text isMuted size="xs">
                            {t('offline.activeTitle', { count: pendingEntries.length })}
                        </Text>
                    )}
                </Stack>
            ),
            description: t('offline.progressDescription'),
            title: t('offline.progressTitle'),
            vertical: true,
        },
        {
            control: (
                <Group gap="xs" justify="flex-end" wrap="nowrap">
                    <Text isMuted size="sm">
                        {status?.folder ?? '-'}
                    </Text>
                    <Button
                        onClick={() => void actions.pickFolder()}
                        size="compact-sm"
                        variant="subtle"
                    >
                        {t('offline.changeFolder')}
                    </Button>
                    <Button
                        onClick={() => void actions.openFolder()}
                        size="compact-sm"
                        variant="subtle"
                    >
                        {t('offline.openFolder')}
                    </Button>
                </Group>
            ),
            description: t('offline.folder_description'),
            title: t('offline.folder'),
            vertical: true,
        },
        {
            control: (
                <Group gap="xs" justify="flex-end" wrap="nowrap">
                    <Text isMuted size="sm">
                        {t('offline.storageValue', {
                            count: status?.count ?? 0,
                            size: formatBytes(status?.size ?? 0),
                        })}
                    </Text>
                    <Button
                        disabled={!status || status.count === 0}
                        onClick={() => void actions.clear()}
                        size="compact-sm"
                        variant="subtle"
                    >
                        {t('offline.removeAll')}
                    </Button>
                </Group>
            ),
            description: t('offline.storage_description'),
            title: t('offline.storage'),
        },
    ];

    return <SettingsSection options={offlineOptions} title={t('offline.title')} />;
});
