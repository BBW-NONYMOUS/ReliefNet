import { type ReactNode } from 'react';
import { View } from 'react-native';

import { Heading } from '@/components/gluestack/heading';
import { ReliefArtwork } from '@/components/illustrations/ReliefArtwork';
import { cn } from '@/lib/cn';
import { AnimatedView, useEnter } from '@/lib/motion';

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
  primary: 'bg-primary-light',
  danger: 'bg-danger-light',
  success: 'bg-success-light',
  muted: 'bg-muted',
} as const;
const toneFg = {
  primary: 'primary',
  danger: 'danger-ink',
  success: 'success-ink',
  muted: 'text-secondary',
} as const;

/**
 * Centered icon chip (or illustration), gluestack Heading, body copy and an
 * optional action. Rises in gently when it appears.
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
  return (
    <AnimatedView
      entering={entering}
      testID={testID}
      className={cn('items-center gap-3', compact ? 'px-4 py-6' : 'px-6 py-10', className)}
    >
      {illustration ??
        (['offline', 'list', 'heart', 'bell'].includes(icon) ? (
          <ReliefArtwork
            kind={icon === 'offline' ? 'offline' : 'empty'}
            width={compact ? 100 : 160}
          />
        ) : (
          <View
            className={cn(
              'items-center justify-center rounded-full',
              compact ? 'h-16 w-16' : 'h-[88px] w-[88px]',
              toneBg[tone],
            )}
          >
            <Icon name={icon} size={compact ? 28 : 42} color={toneFg[tone]} />
          </View>
        ))}
      <Heading
        size="sm"
        className={cn(
          'text-center font-display text-text',
          compact ? 'text-[18px] leading-6' : 'text-[22px] leading-7',
        )}
      >
        {title}
      </Heading>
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
