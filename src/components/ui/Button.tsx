import * as Haptics from 'expo-haptics';
import { forwardRef, useEffect, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Button as GSButton, ButtonSpinner, ButtonText } from '@/components/gluestack/button';
import { cn } from '@/lib/cn';
import { EASE_OUT, FADE_IN, FADE_OUT, usePressScale } from '@/lib/motion';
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

/** RELIEFNET variants → gluestack-ui button variants. */
const gsVariant = {
  cta: 'default',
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
 * gluestack-ui Button in the RELIEFNET palette. md = 52px min height, sm = 48px. Loading keeps the label in layout
 * (invisible) so width never jumps; label and spinner crossfade. Scales to
 * 0.97 while held.
 */
export const Button = forwardRef<ComponentRef<typeof GSButton>, ButtonProps>(function Button(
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

  return (
    // Layout lives on plain Views/StyleSheet (always applied); the animated
    // layers only scale and fade, so the button can't collapse to its icon.
    <View className={cn(block ? 'self-stretch' : 'self-start', outer)}>
      <Animated.View style={press.style}>
        <GSButton
          ref={ref}
          testID={testID}
          variant={gsVariant[variant]}
          size={size === 'md' ? 'lg' : 'sm'}
          isDisabled={inactive}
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
            'rounded-input border border-transparent web:focus-visible:ring-2 web:focus-visible:ring-primary web:focus-visible:ring-offset-2',
            size === 'md' ? 'min-h-[52px] px-5 py-3.5' : 'min-h-12 px-4 py-2.5',
            variant === 'cta' && 'bg-cta data-[active=true]:bg-cta-pressed',
            variant === 'primary' && 'bg-primary data-[active=true]:bg-primary-dark',
            variant === 'secondary' && 'bg-primary-light data-[active=true]:bg-primary/15',
            variant === 'danger' && 'bg-danger data-[active=true]:bg-danger-ink',
            variant === 'ghost' && 'border-border-strong bg-card data-[active=true]:bg-muted',
            // gluestack dims disabled buttons; a loading button should stay vivid.
            loading && 'data-[disabled=true]:opacity-100',
            inner,
          )}
          {...props}
        >
          <Animated.View style={[styles.label, labelStyle]}>
            {leadingIcon ? (
              <Icon name={leadingIcon} size={size === 'md' ? 20 : 16} color={fg[variant]} />
            ) : null}
            <ButtonText
              className={cn(
                'shrink text-center',
                variant === 'cta' ? 'font-bold' : 'font-semibold',
                variant === 'primary' || variant === 'danger'
                  ? 'text-inverse'
                  : variant === 'cta'
                    ? 'text-cta-ink'
                    : variant === 'secondary'
                      ? 'text-primary-dark'
                      : 'text-text',
                size === 'md' ? 'text-[16px] leading-[22px]' : 'text-[15px] leading-[20px]',
              )}
            >
              {title}
            </ButtonText>
            {trailingIcon ? (
              <Icon name={trailingIcon} size={size === 'md' ? 20 : 16} color={fg[variant]} />
            ) : null}
          </Animated.View>
          {loading ? (
            <Animated.View entering={FADE_IN} exiting={FADE_OUT} style={styles.spinner}>
              <ButtonSpinner color={fg[variant]} />
            </Animated.View>
          ) : null}
        </GSButton>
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
