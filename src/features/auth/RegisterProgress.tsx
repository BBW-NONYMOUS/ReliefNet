import { useEffect } from 'react';
import { View } from 'react-native';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { cn } from '@/lib/cn';
import { AnimatedView, EASE_IN_OUT } from '@/lib/motion';

/**
 * Numbered three-step indicator: done steps turn teal with a check, the
 * current step is solid blue, upcoming steps stay grey. The connecting line
 * fills as the user advances. Announced as "Step 2 of 3: Your location".
 */
export function RegisterProgress({ step, labels }: { step: number; labels: string[] }) {
  const { t } = useT();
  const total = labels.length;
  const fill = useSharedValue(step / (total - 1));
  useEffect(() => {
    fill.set(withTiming(step / (total - 1), { duration: 300, easing: EASE_IN_OUT }));
  }, [step, total, fill]);
  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: fill.get() }] }));
  const current = labels[step] ?? '';

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('auth.stepProgress', { n: step + 1, total, label: current })}
      accessibilityValue={{ min: 1, max: total, now: step + 1 }}
      testID="register-progress"
    >
      <View className="flex-row">
        {/* Track runs centre-of-first to centre-of-last circle, behind them. */}
        <View
          className="absolute top-[15px] h-0.5 rounded-pill bg-muted"
          style={{ left: `${50 / total}%`, right: `${50 / total}%` }}
        >
          <AnimatedView
            className="h-0.5 rounded-pill bg-teal"
            style={[{ transformOrigin: 'left' }, fillStyle]}
          />
        </View>
        {labels.map((label, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <View key={label} className="flex-1 items-center gap-1.5">
              <View
                className={cn(
                  'h-8 w-8 items-center justify-center rounded-full border-2',
                  done && 'border-teal bg-teal',
                  active && 'border-primary bg-primary',
                  !done && !active && 'border-border bg-card',
                )}
              >
                {done ? (
                  <Icon name="check" size={16} color="inverse" strokeWidth={3} />
                ) : (
                  <Text variant="footnote" weight="bold" tone={active ? 'inverse' : 'secondary'}>
                    {i + 1}
                  </Text>
                )}
              </View>
              <Text
                variant="label"
                weight={active ? 'semibold' : 'regular'}
                tone={active ? 'default' : 'secondary'}
                className="text-center"
                numberOfLines={2}
              >
                {label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
