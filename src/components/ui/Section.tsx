import { type ReactNode } from 'react';
import { View } from 'react-native';

import { Button as GSButton, ButtonText } from '@/components/gluestack/button';
import { Heading } from '@/components/gluestack/heading';
import { cn } from '@/lib/cn';

import { Text, type TextTone } from './Text';

export interface SectionHeaderProps {
  title: string;
  action?: { label: string; onPress: () => void };
  className?: string;
}

/** "Relief for your purok ........ See all" — gluestack Heading plus a link button. */
export function SectionHeader({ title, action, className }: SectionHeaderProps) {
  return (
    <View className={cn('flex-row items-center justify-between gap-2', className)}>
      <Heading size="sm" className="flex-1 font-semibold text-[16px] leading-[22px] text-text">
        {title}
      </Heading>
      {action ? (
        <GSButton
          variant="link"
          size="sm"
          accessibilityRole="link"
          accessibilityLabel={`${action.label}: ${title}`}
          onPress={action.onPress}
          hitSlop={8}
          className="min-h-11 px-0"
        >
          <ButtonText className="font-medium text-[13px] leading-[18px] text-primary">
            {action.label}
          </ButtonText>
        </GSButton>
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
