import { closeAllModals } from '@mantine/modals';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { OfflineSettings } from '/@/renderer/features/settings/components/offline/offline-settings';
import { AppRoute } from '/@/renderer/router/routes';
import { Button } from '/@/shared/components/button/button';
import { Group } from '/@/shared/components/group/group';
import { Icon } from '/@/shared/components/icon/icon';
import { Stack } from '/@/shared/components/stack/stack';

export const OfflineTab = memo(() => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    return (
        <Stack gap="md">
            <OfflineSettings />
            <Group px="xl">
                <Button
                    leftSection={<Icon icon="download" />}
                    onClick={() => {
                        closeAllModals();
                        navigate(AppRoute.OFFLINE);
                    }}
                    variant="subtle"
                >
                    {t('offline.openDownloads')}
                </Button>
            </Group>
        </Stack>
    );
});
