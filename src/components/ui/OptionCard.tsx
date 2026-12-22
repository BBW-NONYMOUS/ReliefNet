import * as Haptics from 'expo-haptics';
import { useEffect, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { cn } from '@/lib/cn';
import { AnimatedView, EASE_OUT, FADE_IN, FADE_OUT } from '@/lib/motion';
import { colors, motion } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { QuantityStepper } from './QuantityStepper';
import { Text } from './Text';

export interface OptionCardProps {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  /** radio = single choice (round dot); checkbox = multi (square). */
  variant?: 'radio' | 'checkbox';
  icon?: IconName;
  /** Anything on the right: a price, a stepper, a logo. */
  trailing?: ReactNode;
  /** Shows a quantity stepper (checkbox variant). Selecting with qty 0 sets 1. */
  quantity?: { value: number; onChange: (n: number) => void; max?: number; step?: number };
  children?: ReactNode;
  className?: string;
  testID?: string;
}

/**
 * Selectable card row. Selecting fades the border and tint in (150ms) and pops
 * the radio dot / check mark into the indicator.
 */
export function OptionCard({
  title,
  subtitle,
  selected,
  onPress,
  variant = 'radio',
  icon,
  trailing,
  quantity,
  children,
  className,
  testID,
}: OptionCardProps) {
  const progress = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    progress.set(withTiming(selected ? 1 : 0, { duration: motion.fast, easing: EASE_OUT }));
  }, [selected, progress]);
  const cardStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(progress.get(), [0, 1], [colors.border, colors.primary]),
    backgroundColor: interpolateColor(
      progress.get(),
      [0, 1],
      [colors.card, colors['primary-light']],
    ),
  }));
  const indicatorStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(progress.get(), [0, 1], [colors.border, colors.primary]),
    backgroundColor: interpolateColor(progress.get(), [0, 1], [colors.card, colors.primary]),
  }));
  const markStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: 0.5 + progress.get() * 0.5 }],
  }));

  return (
    <AnimatedView
      style={cardStyle}
      className={cn(
        'rounded-card border bg-card shadow-xs',
        selected ? 'border-[1.5px] border-primary bg-primary-light' : 'border-border',
        className,
      )}
    >
      <View className="flex-row items-center">
        <Pressable
          testID={testID}
          accessibilityRole={variant}
          accessibilityState={{ checked: selected }}
          accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            onPress();
          }}
          className="min-h-14 flex-1 flex-row items-center gap-3 py-3 pl-3.5 pr-2"
        >
          <AnimatedView
            style={indicatorStyle}
            className={cn(
              'h-5 w-5 items-center justify-center border-2',
              variant === 'radio' ? 'rounded-full' : 'rounded',
              selected ? 'border-primary bg-primary' : 'border-input bg-card',
            )}
          >
            <AnimatedView style={markStyle}>
              {variant === 'radio' ? (
                <View className="h-2 w-2 rounded-full bg-primary-light" />
              ) : (
                <Icon name="check" size={13} color="inverse" strokeWidth={3.5} />
              )}
            </AnimatedView>
          </AnimatedView>
          {icon ? (
            <Icon name={icon} size={20} color={selected ? 'primary' : 'text-secondary'} />
          ) : null}
          <View className="flex-1">
            <Text variant="body" weight="semibold">
              {title}
            </Text>
            {subtitle ? (
              <Text variant="label" tone="secondary">
                {subtitle}
              </Text>
            ) : null}
          </View>
        </Pressable>
        {quantity ? (
          <View className="pr-2">
            <QuantityStepper
              label={title}
              value={quantity.value}
              max={quantity.max}
              step={quantity.step}
              onChange={quantity.onChange}
            />
          </View>
        ) : trailing ? (
          <View className="pr-3.5">{trailing}</View>
        ) : null}
      </View>
      {children && selected ? (
        <AnimatedView entering={FADE_IN} exiting={FADE_OUT} className="px-3.5 pb-3.5">
          {children}
        </AnimatedView>
      ) : null}
    </AnimatedView>
  );
}
