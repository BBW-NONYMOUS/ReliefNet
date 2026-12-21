import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { cn } from '@/lib/cn';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  /** Radio for single-select groups, checkbox for multi. */
  role?: 'radio' | 'checkbox' | 'button';
  /** White chip on a coloured surface (alert banner actions). */
  onDark?: boolean;
  className?: string;
  testID?: string;
}

export function Chip({
  label,
  selected,
  onPress,
  icon,
  role = 'button',
  onDark,
  className,
  testID,
}: ChipProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole={role}
      accessibilityState={
        role === 'button' ? undefined : { checked: Boolean(selected), selected: Boolean(selected) }
      }
      accessibilityLabel={label}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress?.();
      }}
      hitSlop={{ top: 6, bottom: 6 }}
      // Keep selection changes as native style updates. Toggling NativeWind's
      // shadow utility adds a CSS-variable provider and remounts the chip.
      style={{ boxShadow: !selected && !onDark ? '0 1px 2px rgba(18, 24, 38, 0.05)' : 'none' }}
      className={cn(
        'min-h-9 flex-row items-center gap-1.5 rounded-pill px-3.5 py-2',
        onDark
          ? 'bg-card active:bg-muted'
          : selected
            ? 'border border-primary bg-primary'
            : 'border border-border bg-card active:bg-muted',
        className,
      )}
    >
      {selected && role === 'checkbox' ? (
        <Icon name="check" size={14} color="inverse" strokeWidth={3} />
      ) : null}
      {icon ? (
        <Icon name={icon} size={16} color={selected && !onDark ? 'inverse' : 'text'} />
      ) : null}
      <Text variant="footnote" weight="medium" tone={selected && !onDark ? 'inverse' : 'default'}>
        {label}
      </Text>
    </Pressable>
  );
}

export interface ChipOption<V extends string> {
  value: V;
  label: string;
  icon?: IconName;
}

interface ChipGroupBase<V extends string> {
  options: ChipOption<V>[];
  /** Wrap onto multiple lines (forms) or scroll horizontally (filters). */
  layout?: 'wrap' | 'scroll';
  label?: string;
  error?: string;
  className?: string;
  testID?: string;
}

export type ChipGroupProps<V extends string> = ChipGroupBase<V> &
  (
    | { multiple?: false; value: V | null | undefined; onChange: (value: V) => void }
    | { multiple: true; value: V[]; onChange: (value: V[]) => void }
  );

/** Single- or multi-select pill group with optional horizontal scroll and fade edges. */
export function ChipGroup<V extends string>(props: ChipGroupProps<V>) {
  const { options, layout = 'wrap', label, error, className, testID } = props;
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const isSelected = (v: V) => (props.multiple ? props.value.includes(v) : props.value === v);
  const toggle = (v: V) => {
    if (props.multiple) {
      props.onChange(
        props.value.includes(v) ? props.value.filter((x) => x !== v) : [...props.value, v],
      );
    } else {
      props.onChange(v);
    }
  };

  const chips = options.map((o) => (
    <Chip
      key={o.value}
      label={o.label}
      icon={o.icon}
      selected={isSelected(o.value)}
      role={props.multiple ? 'checkbox' : 'radio'}
      onPress={() => toggle(o.value)}
      testID={testID ? `${testID}-${o.value}` : undefined}
    />
  ));

  return (
    <View
      className={cn('gap-2', className)}
      accessibilityRole={props.multiple ? undefined : 'radiogroup'}
    >
      {label ? (
        <Text variant="footnote" weight="medium" tone="secondary">
          {label}
        </Text>
      ) : null}
      {layout === 'wrap' ? (
        <View className="flex-row flex-wrap gap-2">{chips}</View>
      ) : (
        <View className="-mx-4">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2 px-4"
            scrollEventThrottle={32}
            onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
              setAtStart(contentOffset.x <= 4);
              setAtEnd(contentOffset.x + layoutMeasurement.width >= contentSize.width - 4);
            }}
          >
            {chips}
          </ScrollView>
          {!atStart ? <Fade side="left" /> : null}
          {!atEnd ? <Fade side="right" /> : null}
        </View>
      )}
      {error ? (
        <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function Fade({ side }: { side: 'left' | 'right' }) {
  return (
    <View
      pointerEvents="none"
      className={cn('absolute bottom-0 top-0 w-6', side === 'left' ? 'left-0' : 'right-0')}
      style={{
        experimental_backgroundImage: `linear-gradient(to ${side}, rgba(243,245,249,0), rgba(243,245,249,1))`,
      }}
    />
  );
}
