import { ImpactFeedbackStyle } from 'expo-haptics';
import { View } from 'react-native';

import ReacticxSegmentedControl from '@/components/reacticx/organisms/segmented-control';
import { cn } from '@/lib/utils';
import { colors } from '@/theme/tokens';

import { Text } from './Text';

export interface SegmentedControlProps<V extends string> {
  segments: { value: V; label: string; count?: number }[];
  value: V;
  onChange: (value: V) => void;
  className?: string;
  testID?: string;
}

/**
 * Reacticx segmented control (sliding thumb, drag-to-switch, blur pulse) in the
 * RELIEFNET palette. Each segment is a tab with its own testID
 * (`${testID}-${value}`) and selected state for screen readers.
 */
export function SegmentedControl<V extends string>({
  segments,
  value,
  onChange,
  className,
  testID,
}: SegmentedControlProps<V>) {
  const currentIndex = Math.max(
    0,
    segments.findIndex((s) => s.value === value),
  );

  return (
    <View className={cn('self-stretch', className)}>
      <ReacticxSegmentedControl
        currentIndex={currentIndex}
        onChange={(index) => {
          const next = segments[index];
          if (next && next.value !== value) onChange(next.value);
        }}
        segmentedControlBackgroundColor={colors.muted}
        activeSegmentBackgroundColor={colors.card}
        dividerColor={colors.border}
        borderRadius={10}
        paddingVertical={4}
        hapticStyle={ImpactFeedbackStyle.Light}
        containerProps={{ testID, accessibilityRole: 'tablist' }}
        getSegmentProps={(index) => {
          const s = segments[index];
          return {
            testID: testID && s ? `${testID}-${s.value}` : undefined,
            accessibilityRole: 'tab',
            accessibilityLabel: s?.count ? `${s.label}, ${s.count}` : s?.label,
            accessibilityState: { selected: index === currentIndex },
          };
        }}
      >
        {segments.map((s) => {
          const active = s.value === value;
          return (
            <View
              key={s.value}
              className="min-h-10 flex-row items-center justify-center gap-1.5 px-1 py-1.5"
            >
              <Text
                variant="footnote"
                weight={active ? 'semibold' : 'medium'}
                tone={active ? 'default' : 'secondary'}
                numberOfLines={1}
              >
                {s.label}
              </Text>
              {s.count ? (
                <View
                  className={cn('min-w-5 rounded-pill px-1.5', active ? 'bg-primary' : 'bg-border')}
                >
                  <Text
                    variant="caption"
                    weight="semibold"
                    tone={active ? 'inverse' : 'secondary'}
                    className="text-center"
                  >
                    {s.count}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </ReacticxSegmentedControl>
    </View>
  );
}
