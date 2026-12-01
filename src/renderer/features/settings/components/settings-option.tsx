import React, { memo } from 'react';

import styles from './settings-option.module.css';

import { Group } from '/@/shared/components/group/group';
import { Icon } from '/@/shared/components/icon/icon';
import { Stack } from '/@/shared/components/stack/stack';
import { Text } from '/@/shared/components/text/text';
import { Tooltip } from '/@/shared/components/tooltip/tooltip';

interface SettingsOptionProps {
    control: React.ReactNode;
    description?: React.ReactNode | string;
    indent?: boolean;
    note?: string;
    showDescription?: boolean;
    title: React.ReactNode | string;
    vertical?: boolean;
}

export const SettingsOptions = memo(
    ({
        control,
        description,
        indent,
        note,
        showDescription = true,
        title,
        vertical,
    }: SettingsOptionProps) => {
        const titleNode = (
            <Group>
                <Text isNoSelect size="md">
                    {title}
                </Text>
                {note && (
                    <Tooltip label={note} openDelay={0}>
                        <Icon icon="info" />
                    </Tooltip>
                )}
            </Group>
        );

        const descriptionNode =
            showDescription &&
            (React.isValidElement(description) ? (
                description
            ) : (
                <Text isMuted isNoSelect size="sm">
                    {description}
                </Text>
            ));

        if (vertical) {
            return (
                <Stack className={indent ? styles.rowIndented : undefined} gap="xs" w="100%">
                    {titleNode}
                    {descriptionNode}
                    <Group mt="sm" w="100%" wrap="nowrap">
                        {control}
                    </Group>
                </Stack>
            );
        }

        return (
            <>
                <Group
                    className={indent ? styles.rowIndented : styles.row}
                    justify="space-between"
                    wrap="nowrap"
                >
                    <Stack
                        gap="xs"
                        style={{
                            display: 'flex',
                            maxWidth: '50%',
                        }}
                    >
                        {titleNode}
                        {descriptionNode}
                    </Stack>
                    <Group justify="flex-end">{control}</Group>
                </Group>
            </>
        );
    },
);
