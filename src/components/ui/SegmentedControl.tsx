import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';

import { Text } from './Text';

export interface SegmentedControlProps<V extends string> {
  segments: { value: V; label: string; count?: number }[];
  value: V;
  onChange: (value: V) => void;
  className?: string;
  testID?: string;
}

export function SegmentedControl<V extends string>({
  segments,
  value,
  onChange,
  className,
  testID,
}: SegmentedControlProps<V>) {
  return (
    <View
      testID={testID}
      accessibilityRole="tablist"
      className={cn('flex-row gap-1 rounded-lg bg-muted p-1', className)}
    >
      {segments.map((s) => {
        const active = s.value === value;
        return (
          <Pressable
            key={s.value}
            testID={testID ? `${testID}-${s.value}` : undefined}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) Haptics.selectionAsync().catch(() => {});
              onChange(s.value);
            }}
            className={cn(
              'min-h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-md px-2 py-2',
              active && 'bg-card',
            )}
            // Adding a shadow utility after mount upgrades NativeWind's variable
            // provider and can crash when its warning traverses navigation context.
            style={active ? { boxShadow: '0 1px 2px rgba(18, 24, 38, 0.05)' } : undefined}
          >
            <Text
              variant="footnote"
              weight={active ? 'semibold' : 'medium'}
              tone={active ? 'default' : 'secondary'}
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
          </Pressable>
        );
      })}
    </View>
  );
}
