import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { cn } from '@/lib/utils';
import { colors } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface ListGroupProps {
  /** Small section label above the group ("Settings"). */
  title?: string;
  children: ReactNode;
  className?: string;
  testID?: string;
}

/**
 * Settings group in the Reacticx profile-settings-v3 style: an uppercase
 * section label over one smooth-cornered card (iOS continuous curve) whose rows
 * are split by hairlines inset past the icon tile.
 */
export function ListGroup({ title, children, className, testID }: ListGroupProps) {
  const rows = Children.toArray(children).filter(isValidElement) as ReactElement[];
  return (
    <View className={cn('gap-2.5', className)} testID={testID}>
      {title ? (
        <Text
          variant="caption"
          weight="medium"
          tone="secondary"
          className="ml-1 uppercase tracking-[0.9px]"
          accessibilityRole="header"
        >
          {title}
        </Text>
      ) : null}
      <View style={styles.card}>
        {rows.map((row, i) => (
          <View key={row.key ?? i}>
            {row}
            {i < rows.length - 1 ? <View style={styles.separator} /> : null}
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

/**
 * One row of a ListGroup: tinted squircle icon tile, label/hint, value or
 * control, chevron. 56px tall; dims while pressed.
 */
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
        <View
          style={[styles.tile, { backgroundColor: danger ? colors['danger-light'] : colors['primary-light'] }]}
        >
          <Icon name={icon} size={18} color={danger ? 'danger-ink' : 'primary'} />
        </View>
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
            <Text variant="footnote" tone="secondary">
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
          {onPress && !danger ? <Icon name="chevronRight" size={18} color="border-strong" /> : null}
        </>
      )}
    </>
  );
  const cls = 'min-h-14 flex-row items-center gap-3.5 px-3.5 py-2';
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

/** Inset = row padding (14) + tile (34) + gap (14). */
const SEPARATOR_INSET = 62;

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: SEPARATOR_INSET,
    backgroundColor: colors.border,
  },
  tile: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
