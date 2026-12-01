import { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { formatBytes } from '/@/renderer/features/offline/format-bytes';
import { useOfflineStore } from '/@/renderer/features/offline/offline-store';
import { ActionIcon } from '/@/shared/components/action-icon/action-icon';
import { Group } from '/@/shared/components/group/group';
import { Icon } from '/@/shared/components/icon/icon';
import { Paper } from '/@/shared/components/paper/paper';
import { Progress } from '/@/shared/components/progress/progress';
import { Stack } from '/@/shared/components/stack/stack';
import { Text } from '/@/shared/components/text/text';

/**
 * A library download queues hundreds of tracks, so only a few rows are shown.
 * Rendering every queued entry on each progress tick would block the renderer.
 */
const MAX_VISIBLE_ENTRIES = 6;

const isPending = (status: string) => status === 'downloading' || status === 'queued';

/**
 * Live progress is rate limited in the main process, but it still updates a few
 * times per second. Keeping the subscription in these small components keeps the
 * library grid and the track list of the page from re-rendering with it.
 */
export const OfflineQueueIndicator = memo(() => {
    const { t } = useTranslation();
    const doneCount = useOfflineStore((state) => Object.keys(state.items).length);
    const paused = useOfflineStore((state) => state.status?.paused ?? false);
    const actions = useOfflineStore((state) => state.actions);
    const pendingCount = useOfflineStore((state) => {
        let count = 0;

        for (const entry of Object.values(state.progress)) {
            if (isPending(entry.status)) {
                count += 1;
            }
        }

        return count;
    });

    if (pendingCount === 0) {
        return null;
    }

    const totalCount = doneCount + pendingCount;

    return (
        <Group gap="xs" wrap="nowrap">
            <Progress
                radius="xl"
                size="md"
                style={{ width: 120 }}
                value={Math.round((doneCount / totalCount) * 100)}
            />
            <Text isMuted size="xs">
                {paused
                    ? t('offline.paused')
                    : t('offline.progressValue', { done: doneCount, total: totalCount })}
            </Text>
            <ActionIcon
                aria-label={paused ? t('offline.resume') : t('offline.pause')}
                icon={paused ? 'mediaPlay' : 'mediaPause'}
                onClick={() => void (paused ? actions.resume() : actions.pause())}
                size="md"
                tooltip={{ label: paused ? t('offline.resume') : t('offline.pause'), openDelay: 0 }}
                variant="subtle"
            />
        </Group>
    );
});

export const OfflineQueue = memo(() => {
    const { t } = useTranslation();
    const progress = useOfflineStore((state) => state.progress);
    const actions = useOfflineStore((state) => state.actions);

    const pending = useMemo(
        () =>
            Object.values(progress)
                .filter((entry) => isPending(entry.status))
                .sort((a, b) => a.status.localeCompare(b.status)),
        [progress],
    );

    if (pending.length === 0) {
        return null;
    }

    const visible = pending.slice(0, MAX_VISIBLE_ENTRIES);
    const hidden = pending.length - visible.length;

    return (
        <Paper p="md" radius="md">
            <Stack gap="sm">
                <Group gap="xs">
                    <Icon icon="download" />
                    <Text fw={600} size="sm">
                        {t('offline.activeTitle', { count: pending.length })}
                    </Text>
                </Group>
                {visible.map((entry) => (
                    <Group gap="sm" key={entry.key} wrap="nowrap">
                        <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
                            <Group gap="sm" justify="space-between" wrap="nowrap">
                                <Text size="sm" truncate>
                                    {entry.name ?? entry.key}
                                </Text>
                                <Text isMuted size="xs">
                                    {entry.status === 'queued'
                                        ? t('offline.queued')
                                        : `${entry.percent}%`}
                                </Text>
                            </Group>
                            <Progress
                                animated={entry.status === 'downloading'}
                                radius="xl"
                                size="sm"
                                striped={entry.status === 'downloading'}
                                value={entry.status === 'queued' ? 0 : entry.percent}
                            />
                            {entry.total > 0 && (
                                <Text isMuted size="xs">
                                    {formatBytes(entry.received)} / {formatBytes(entry.total)}
                                </Text>
                            )}
                        </Stack>
                        <ActionIcon
                            aria-label={t('offline.cancel')}
                            icon="x"
                            onClick={() => void actions.cancel(entry.key)}
                            size="md"
                            tooltip={{ label: t('offline.cancel'), openDelay: 0 }}
                            variant="subtle"
                        />
                    </Group>
                ))}
                {hidden > 0 && (
                    <Text isMuted size="xs">
                        {t('offline.queuedMore', { count: hidden })}
                    </Text>
                )}
            </Stack>
        </Paper>
    );
});
