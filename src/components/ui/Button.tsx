import * as Haptics from 'expo-haptics';
import { forwardRef, useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View, type View as RNView } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Button as RNRButton } from '@/components/reusables/button';
import { Text as RNRText } from '@/components/reusables/text';
import { EASE_OUT, FADE_IN, FADE_OUT, usePressScale } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { colors, motion } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';

import type { PressableProps } from 'react-native';

/**
 * cta = amber call to action with dark text (Donate, Report, Submit): one per screen.
 * primary = brand blue. ghost = white with a 3:1 outline.
 */
export type ButtonVariant = 'cta' | 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'md' | 'sm';

export interface ButtonProps extends Omit<PressableProps, 'children'> {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leadingIcon?: IconName;
  trailingIcon?: IconName;
  /** Stretch to fill the row (default) or hug the label. */
  block?: boolean;
  haptic?: boolean;
  className?: string;
  testID?: string;
}

/** RELIEFNET variants → React Native Reusables button variants (see reusables/button.tsx). */
const rnrVariant = {
  cta: 'cta',
  primary: 'default',
  secondary: 'secondary',
  danger: 'destructive',
  ghost: 'outline',
} as const;

const fg: Record<ButtonVariant, string> = {
  cta: colors['cta-ink'],
  primary: colors.inverse,
  secondary: colors.primary,
  danger: colors.inverse,
  ghost: colors.text,
};

/**
 * Classes that place the button in its parent (flex share, alignment, margins,
 * width) go on the animated wrapper so the whole button scales as one piece;
 * everything else styles the button itself.
 */
const PLACEMENT =
  /^-?(flex-(\d+|auto|none|initial|\[)|grow|shrink|basis-|self-|m[trblxy]?-|w-|min-w-|max-w-)/;

function splitClasses(className?: string) {
  const outer: string[] = [];
  const inner: string[] = [];
  for (const c of className?.split(/\s+/) ?? []) {
    if (c) (PLACEMENT.test(c) ? outer : inner).push(c);
  }
  return { outer: outer.join(' '), inner: inner.join(' ') };
}

/**
 * React Native Reusables Button in the RELIEFNET palette. md = 52px min height,
 * sm = 48px. Loading keeps the label in layout (invisible) so width never
 * jumps; label and spinner crossfade. Scales to 0.97 while held.
 */
export const Button = forwardRef<RNView, ButtonProps>(function Button(
  {
    title,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled,
    leadingIcon,
    trailingIcon,
    block = true,
    haptic = true,
    className,
    onPress,
    onPressIn,
    onPressOut,
    testID,
    ...props
  },
  ref,
) {
  const inactive = Boolean(disabled || loading);
  const press = usePressScale();
  const { outer, inner } = splitClasses(className);

  const labelOpacity = useSharedValue(loading ? 0 : 1);
  useEffect(() => {
    labelOpacity.set(withTiming(loading ? 0 : 1, { duration: motion.fast, easing: EASE_OUT }));
  }, [loading, labelOpacity]);
  const labelStyle = useAnimatedStyle(() => ({ opacity: labelOpacity.get() }));
  const iconSize = size === 'md' ? 20 : 16;

  return (
    // Layout lives on plain Views/StyleSheet (always applied); the animated
    // layers only scale and fade, so the button can't collapse to its icon.
    <View className={cn(block ? 'self-stretch' : 'self-start', outer)}>
      <Animated.View style={press.style}>
        <RNRButton
          ref={ref as never}
          testID={testID}
          variant={rnrVariant[variant]}
          size={size === 'md' ? 'md' : 'touch'}
          disabled={inactive}
          accessibilityRole="button"
          accessibilityLabel={title}
          accessibilityState={{ disabled: inactive, busy: loading }}
          hitSlop={size === 'sm' ? 4 : undefined}
          pressRetentionOffset={16}
          onPressIn={(e) => {
            press.onPressIn();
            onPressIn?.(e);
          }}
          onPressOut={(e) => {
            press.onPressOut();
            onPressOut?.(e);
          }}
          onPress={(e) => {
            if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            onPress?.(e);
          }}
          className={cn(
            'web:focus-visible:ring-2 web:focus-visible:ring-primary web:focus-visible:ring-offset-2',
            // RNR dims disabled buttons; a loading button should stay vivid.
            loading && 'opacity-100',
            inner,
          )}
          {...props}
        >
          <Animated.View style={[styles.label, labelStyle]}>
            {leadingIcon ? <Icon name={leadingIcon} size={iconSize} color={fg[variant]} /> : null}
            <RNRText
              className={cn(
                'shrink text-center',
                variant === 'cta' ? 'font-bold' : 'font-semibold',
              )}
            >
              {title}
            </RNRText>
            {trailingIcon ? <Icon name={trailingIcon} size={iconSize} color={fg[variant]} /> : null}
          </Animated.View>
          {loading ? (
            <Animated.View entering={FADE_IN} exiting={FADE_OUT} style={styles.spinner}>
              <ActivityIndicator color={fg[variant]} />
            </Animated.View>
          ) : null}
        </RNRButton>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  // No flexShrink on the row: inside a content-sized button that can measure
  // the label at zero width. Only the text itself may shrink (and wrap).
  label: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  spinner: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
