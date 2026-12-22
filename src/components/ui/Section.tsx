import { type ReactNode } from 'react';
import { View } from 'react-native';

import { Button as RNRButton } from '@/components/reusables/button';
import { Text as RNRText } from '@/components/reusables/text';
import { cn } from '@/lib/utils';

import { Text, type TextTone } from './Text';

export interface SectionHeaderProps {
  title: string;
  action?: { label: string; onPress: () => void };
  className?: string;
}

/** "Relief for your purok ........ See all" — display heading plus a React Native Reusables link button. */
export function SectionHeader({ title, action, className }: SectionHeaderProps) {
  return (
    <View className={cn('flex-row items-center justify-between gap-2', className)}>
      <Text variant="headline" display accessibilityRole="header" className="flex-1">
        {title}
      </Text>
      {action ? (
        <RNRButton
          variant="link"
          size="touch"
          accessibilityRole="link"
          accessibilityLabel={`${action.label}: ${title}`}
          onPress={action.onPress}
          hitSlop={8}
          className="px-0"
        >
          <RNRText className="text-primary-dark">{action.label}</RNRText>
        </RNRButton>
      ) : null}
    </View>
  );
}

export interface KeyValueProps {
  label: string;
  value: ReactNode;
  tone?: TextTone;
  className?: string;
}

/** Label left, value right — detail and receipt rows. */
export function KeyValue({ label, value, tone = 'default', className }: KeyValueProps) {
  return (
    <View
      className={cn('flex-row justify-between gap-3', className)}
      accessible
      accessibilityLabel={typeof value === 'string' ? `${label}: ${value}` : label}
    >
      <Text variant="footnote" tone="secondary">
        {label}
      </Text>
      {typeof value === 'string' ? (
        <Text
          variant="footnote"
          weight="medium"
          tone={tone}
          className="flex-1 text-right"
          selectable
        >
          {value}
        </Text>
      ) : (
        value
      )}
    </View>
  );
}

/** Small group label inside forms. */
export function FieldLabel({ children, className }: { children: string; className?: string }) {
  return (
    <Text variant="footnote" weight="medium" tone="secondary" className={className}>
      {children}
    </Text>
  );
}
