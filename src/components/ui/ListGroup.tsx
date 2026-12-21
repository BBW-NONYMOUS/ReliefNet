import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface ListGroupProps {
  /** Small section label above the group ("Settings"). */
  title?: string;
  children: ReactNode;
  className?: string;
  testID?: string;
}

/** Rows stacked in one flat card with hairline dividers, under an optional section label. */
export function ListGroup({ title, children, className, testID }: ListGroupProps) {
  const rows = Children.toArray(children).filter(isValidElement) as ReactElement[];
  return (
    <View className={cn('gap-2', className)} testID={testID}>
      {title ? (
        <Text
          variant="label"
          weight="bold"
          className="mx-1 uppercase tracking-wider text-text-secondary"
          accessibilityRole="header"
        >
          {title}
        </Text>
      ) : null}
      <View className="overflow-hidden rounded-card border border-border bg-card">
        {rows.map((row, i) => (
          <View key={row.key ?? i} className={cn(i < rows.length - 1 && 'border-b border-muted')}>
            {row}
          </View>
        ))}
      </View>
    </View>
  );
}

export interface ListRowProps {
  label: string;
  /** Second line under the label. */
  hint?: string;
  icon?: IconName;
  /** Value shown on the right (e.g. the current language). */
  value?: string;
  /** Count pill on the right. */
  count?: number;
  /** Custom trailing control (a Toggle). Replaces value and chevron. */
  trailing?: ReactNode;
  tone?: 'default' | 'danger';
  onPress?: () => void;
  testID?: string;
}

/** One row of a ListGroup: icon tile, label/hint, value or control, chevron. 56px tall. */
export function ListRow({
  label,
  hint,
  icon,
  value,
  count,
  trailing,
  tone = 'default',
  onPress,
  testID,
}: ListRowProps) {
  const danger = tone === 'danger';
  const body = (
    <>
      {icon ? (
        danger ? (
          <Icon name={icon} size={20} color="danger-ink" />
        ) : (
          <View className="h-9 w-9 items-center justify-center rounded-[10px] bg-primary-light">
            <Icon name={icon} size={20} color="primary" />
          </View>
        )
      ) : null}
      <View className="flex-1">
        <Text
          variant="body"
          weight={danger ? 'semibold' : 'medium'}
          className={danger ? 'text-danger-ink' : undefined}
        >
          {label}
        </Text>
        {hint ? (
          <Text variant="label" tone="secondary">
            {hint}
          </Text>
        ) : null}
      </View>
      {trailing ?? (
        <>
          {value ? (
            <Text variant="callout" weight="semibold" className="text-primary-dark">
              {value}
            </Text>
          ) : null}
          {count ? (
            <View className="min-w-6 items-center rounded-pill bg-warning-light px-2 py-0.5">
              <Text variant="label" weight="bold" tone="warning">
                {count > 99 ? '99+' : count}
              </Text>
            </View>
          ) : null}
          {onPress && !danger ? <Icon name="chevronRight" size={20} color="border-strong" /> : null}
        </>
      )}
    </>
  );
  const cls = 'min-h-14 flex-row items-center gap-3 px-3.5 py-2';
  return onPress ? (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={[label, value, hint].filter(Boolean).join(', ')}
      onPress={onPress}
      className={cn(cls, 'active:bg-muted')}
    >
      {body}
    </Pressable>
  ) : (
    <View testID={testID} className={cls} accessible={!trailing}>
      {body}
    </View>
  );
}
