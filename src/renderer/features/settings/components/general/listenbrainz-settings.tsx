import isElectron from 'is-electron';
import { memo, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
    SettingOption,
    SettingsSection,
} from '/@/renderer/features/settings/components/settings-section';
import { useSettingsStore, useSettingsStoreActions } from '/@/renderer/store/settings.store';
import { Button } from '/@/shared/components/button/button';
import { PasswordInput } from '/@/shared/components/password-input/password-input';
import { Stack } from '/@/shared/components/stack/stack';
import { Switch } from '/@/shared/components/switch/switch';
import { TextInput } from '/@/shared/components/text-input/text-input';
import { Text } from '/@/shared/components/text/text';
import { toast } from '/@/shared/components/toast/toast';

interface QueueStatus {
    lastError: null | string;
    lastSubmittedAt: null | string;
    pending: number;
    submitted: number;
}

export const ListenBrainzSettings = memo(() => {
    const { t } = useTranslation();
    const { setSettings } = useSettingsStoreActions();
    const listenBrainz = useSettingsStore((state) => state.playback.listenBrainz);
    const [status, setStatus] = useState<null | QueueStatus>(null);
    const [checking, setChecking] = useState(false);

    const hasApi = isElectron() && Boolean(window.api?.listenbrainz);

    // The queue lives in the main process, so failed submissions survive a restart.
    useEffect(() => {
        if (!hasApi) {
            return;
        }

        let active = true;
        const read = () => {
            window.api.listenbrainz
                .status()
                .then((next) => {
                    if (active) {
                        setStatus(next);
                    }
                })
                .catch(() => undefined);
        };

        read();
        const timer = setInterval(read, 5000);

        return () => {
            active = false;
            clearInterval(timer);
        };
    }, [hasApi]);

    const checkToken = async () => {
        if (!hasApi || !listenBrainz.token) {
            return;
        }

        setChecking(true);

        try {
            const result = await window.api.listenbrainz.validateToken({
                instanceUrl: listenBrainz.instanceUrl,
                token: listenBrainz.token,
            });

            if (result.valid) {
                toast.success({
                    message: t('setting.listenBrainzTokenValid', { name: result.userName ?? '' }),
                });
            } else {
                toast.error({
                    message: result.error ?? t('setting.listenBrainzTokenInvalid'),
                });
            }
        } finally {
            setChecking(false);
        }
    };

    const statusLines: string[] = [];

    if (status) {
        if (status.pending > 0) {
            statusLines.push(t('setting.listenBrainzPending', { count: status.pending }));
        }

        if (status.submitted > 0) {
            statusLines.push(t('setting.listenBrainzSubmitted', { count: status.submitted }));
        }

        if (status.lastError) {
            statusLines.push(t('setting.listenBrainzLastError', { error: status.lastError }));
        }

        if (statusLines.length === 0) {
            statusLines.push(t('setting.listenBrainzStatus_idle'));
        }
    }

    const listenBrainzOptions: SettingOption[] = [
        {
            control: (
                <Switch
                    aria-label="Toggle ListenBrainz"
                    defaultChecked={listenBrainz.enabled}
                    onChange={(e) => {
                        setSettings({
                            playback: {
                                listenBrainz: {
                                    enabled: e.currentTarget.checked,
                                },
                            },
                        });
                    }}
                />
            ),
            description: t('setting.listenBrainzScrobble', {
                context: 'description',
            }),
            title: t('setting.listenBrainzScrobble'),
        },
        {
            control: (
                <PasswordInput
                    defaultValue={listenBrainz.token}
                    onBlur={(e) => {
                        const token = e.currentTarget.value.trim();

                        if (token !== listenBrainz.token) {
                            setSettings({
                                playback: {
                                    listenBrainz: {
                                        token,
                                    },
                                },
                            });

                            // Keep it out of localStorage, the main process holds
                            // it encrypted in the OS keychain.
                            void window.api?.localSettings
                                ?.secretSet('listenbrainzToken', token)
                                .catch(() => undefined);
                        }
                    }}
                    placeholder={t('setting.listenBrainzToken', {
                        context: 'placeholder',
                    })}
                    width="100%"
                />
            ),
            description: t('setting.listenBrainzToken', {
                context: 'description',
            }),
            title: t('setting.listenBrainzToken'),
            vertical: true,
        },
        {
            control: (
                <TextInput
                    defaultValue={listenBrainz.instanceUrl}
                    onBlur={(e) => {
                        const instanceUrl = e.currentTarget.value.trim();

                        if (instanceUrl !== listenBrainz.instanceUrl) {
                            setSettings({
                                playback: {
                                    listenBrainz: {
                                        instanceUrl,
                                    },
                                },
                            });
                        }
                    }}
                    placeholder="https://api.listenbrainz.org"
                    width="100%"
                />
            ),
            description: t('setting.listenBrainzInstanceUrl', {
                context: 'description',
            }),
            title: t('setting.listenBrainzInstanceUrl'),
            vertical: true,
        },
        {
            control: (
                <Button
                    disabled={!hasApi || !listenBrainz.token}
                    loading={checking}
                    onClick={() => void checkToken()}
                    size="compact-sm"
                    variant="subtle"
                >
                    {t('setting.listenBrainzCheckToken')}
                </Button>
            ),
            description: t('setting.listenBrainzStatus', { context: 'description' }),
            title: t('setting.listenBrainzStatus'),
            vertical: true,
        },
    ];

    return (
        <SettingsSection
            extra={
                statusLines.length > 0 ? (
                    <Stack gap="xs">
                        {statusLines.map((line) => (
                            <Text isMuted key={line} size="xs">
                                {line}
                            </Text>
                        ))}
                    </Stack>
                ) : undefined
            }
            options={listenBrainzOptions}
            title={t('page.setting.listenBrainzScrobble')}
        />
    );
});
