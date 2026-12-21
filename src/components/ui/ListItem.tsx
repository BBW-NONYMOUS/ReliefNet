import { type ReactNode } from 'react';
import { View } from 'react-native';

import { cn } from '@/lib/cn';

import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { StatusBadge } from './StatusBadge';
import { Text } from './Text';

export type IconTint = 'primary' | 'danger' | 'success' | 'warning' | 'muted';

const tint: Record<
  IconTint,
  { bg: string; fg: 'primary' | 'danger' | 'success' | 'warning' | 'text-secondary' }
> = {
  primary: { bg: 'bg-primary-light', fg: 'primary' },
  danger: { bg: 'bg-danger-light', fg: 'danger' },
  success: { bg: 'bg-success-light', fg: 'success' },
  warning: { bg: 'bg-warning-light', fg: 'warning' },
  muted: { bg: 'bg-muted', fg: 'text-secondary' },
};

export interface ListItemProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  iconTint?: IconTint;
  /** Backend status → trailing badge. */
  status?: string;
  statusLabel?: string;
  trailing?: ReactNode;
  /** Show a chevron when pressable and nothing else is trailing. */
  chevron?: boolean;
  onPress?: () => void;
  unread?: boolean;
  className?: string;
  testID?: string;
}

/** gluestack card-styled row: round tinted icon, title/subtitle and a trailing badge or chevron. */
export function ListItem({
  title,
  subtitle,
  icon,
  iconTint = 'primary',
  status,
  statusLabel,
  trailing,
  chevron,
  onPress,
  unread,
  className,
  testID,
}: ListItemProps) {
  const content = (
    <>
      {icon ? (
        <View
          className={cn('h-10 w-10 items-center justify-center rounded-full', tint[iconTint].bg)}
        >
          <Icon name={icon} size={20} color={tint[iconTint].fg} />
        </View>
      ) : null}
      <View className="flex-1 gap-0.5">
        <Text variant="body" weight="semibold" numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="label" tone="secondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {status ? <StatusBadge status={status} label={statusLabel} /> : trailing}
      {unread ? (
        <View className="h-2.5 w-2.5 rounded-full bg-danger" accessibilityLabel="unread" />
      ) : null}
      {onPress && (chevron ?? (!status && !trailing)) ? (
        <Icon name="chevronRight" size={18} color="text-secondary" />
      ) : null}
    </>
  );
  const cls = cn(
    'min-h-16 flex-row items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-3 shadow-xs',
    className,
  );

  return onPress ? (
    <PressableScale testID={testID} accessibilityRole="button" onPress={onPress} className={cls}>
      {content}
    </PressableScale>
  ) : (
    <View testID={testID} className={cls} accessible>
      {content}
    </View>
  );
}
