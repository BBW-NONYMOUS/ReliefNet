import { type ReactNode } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { ReliefArtwork } from '@/components/illustrations/ReliefArtwork';
import { HaloScene } from '@/components/reacticx/blocks/empty-gift-v1';
import { InboxSkeletonStack } from '@/components/reacticx/blocks/empty-inbox-v1';
import { AnimatedView, useEnter } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { colors } from '@/theme/tokens';

import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface EmptyStateProps {
  title: string;
  body?: string;
  icon?: IconName;
  /** An illustration replaces the icon chip. */
  illustration?: ReactNode;
  tone?: 'primary' | 'danger' | 'success' | 'muted';
  action?: { label: string; onPress: () => void; icon?: IconName };
  compact?: boolean;
  className?: string;
  testID?: string;
}

const toneBg = {
  primary: colors['primary-light'],
  danger: colors['danger-light'],
  success: colors['success-light'],
  muted: colors.muted,
} as const;
const toneFg = {
  primary: 'primary',
  danger: 'danger-ink',
  success: 'success-ink',
  muted: 'text-secondary',
} as const;
const toneRing = {
  primary: colors.primary,
  danger: colors.danger,
  success: colors.success,
  muted: colors['border-strong'],
} as const;

/** "Nothing in this list yet" icons get the Reacticx inbox ghost rows. */
const LIST_ICONS: IconName[] = ['list', 'bell', 'search'];

/**
 * Empty state built from the Reacticx empty-state blocks: list-like empties
 * (list, bell, search) show the pulsing ghost-row stack from empty-inbox-v1;
 * everything else sits the icon chip inside the halo from empty-gift-v1.
 * Offline keeps the RELIEFNET artwork. Then title, body and an optional
 * action. Rises in gently when it appears.
 */
export function EmptyState({
  title,
  body,
  icon = 'info',
  illustration,
  tone = 'primary',
  action,
  compact,
  className,
  testID,
}: EmptyStateProps) {
  const entering = useEnter(0);
  const reduced = useReducedMotion();

  const art =
    illustration ??
    (icon === 'offline' ? (
      <ReliefArtwork kind="offline" width={compact ? 100 : 160} />
    ) : LIST_ICONS.includes(icon) ? (
      <View className="items-center">
        <InboxSkeletonStack
          animated={!reduced}
          scale={compact ? 0.62 : 0.85}
          color={colors.muted}
          strongColor={tone === 'muted' ? colors.border : toneBg[tone]}
        />
        <View
          className={cn(
            'absolute items-center justify-center rounded-full border-4 border-card',
            compact ? '-bottom-1 h-11 w-11' : 'bottom-0 h-14 w-14',
          )}
          style={{ backgroundColor: toneBg[tone] }}
        >
          <Icon name={icon} size={compact ? 20 : 26} color={toneFg[tone]} />
        </View>
      </View>
    ) : (
      <HaloScene
        size={compact ? 120 : 176}
        ringColor={toneRing[tone]}
        coreColor={tone === 'muted' ? colors.bg : toneBg[tone]}
      >
        <View
          className={cn(
            'items-center justify-center rounded-full bg-card',
            compact ? 'h-14 w-14' : 'h-20 w-20',
          )}
          style={{ boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)' }}
        >
          <Icon name={icon} size={compact ? 26 : 38} color={toneFg[tone]} />
        </View>
      </HaloScene>
    ));

  return (
    <AnimatedView
      entering={entering}
      testID={testID}
      className={cn('items-center gap-3', compact ? 'px-4 py-6' : 'px-6 py-10', className)}
    >
      {art}
      <Text
        display
        variant={compact ? 'headline' : 'title3'}
        accessibilityRole="header"
        className="text-center"
      >
        {title}
      </Text>
      {body ? (
        <Text variant="body" tone="secondary" className="max-w-80 text-center">
          {body}
        </Text>
      ) : null}
      {action ? (
        <Button
          title={action.label}
          leadingIcon={action.icon}
          variant="secondary"
          size="sm"
          block={false}
          className="mt-1 self-center"
          onPress={action.onPress}
        />
      ) : null}
    </AnimatedView>
  );
}
