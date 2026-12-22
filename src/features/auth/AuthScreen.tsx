import { router } from 'expo-router';
import { Children, isValidElement, useEffect, type ReactNode, type RefObject } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AssetImage } from '@/components/illustrations/AssetImage';
import { ReliefArtwork, type ReliefArtworkKind } from '@/components/illustrations/ReliefArtwork';
import { Button as RNRButton } from '@/components/reusables/button';
import { Separator } from '@/components/reusables/separator';
import { Text as RNRText } from '@/components/reusables/text';
import { Button, Icon, Reveal, Text, type ButtonProps } from '@/components/ui';
import { ControlledTextField, type ControlledTextFieldProps } from '@/components/ui/TextField';
import { useT } from '@/i18n';
import { cn } from '@/lib/utils';
import { AnimatedView } from '@/lib/motion';
import { colors } from '@/theme/tokens';

import type { FieldValues } from 'react-hook-form';

export function AuthBrand({ size = 112, inverse = false }: { size?: number; inverse?: boolean }) {
  return (
    <AssetImage
      name={inverse ? 'logo_mark_white' : 'logo_vertical'}
      width={size}
      height={size}
      label="RELIEFNET"
    />
  );
}

const FLOAT_EASE = Easing.bezier(0.37, 0, 0.63, 1); // sine in-out: constant, calm motion

/** Slow 6px bob for the welcome artwork; still when reduced motion is on. */
function Floating({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    // Starts after the entrance has settled, then drifts up and back forever.
    y.set(
      withDelay(600, withRepeat(withTiming(-6, { duration: 2600, easing: FLOAT_EASE }), -1, true)),
    );
  }, [reduced, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return <AnimatedView style={style}>{children}</AnimatedView>;
}

/**
 * React Native Reusables authentication page: white canvas, compact brand mark,
 * bold heading with a muted subtitle, and a narrow centred form column.
 * Header and form blocks rise in on a short stagger.
 *
 * `compact` top-aligns the column with a smaller mark (multi-step forms);
 * `footer` pins actions above the home indicator and the keyboard.
 */
export function AuthScreen({
  title,
  subtitle,
  children,
  back = true,
  onBack,
  testID,
  artwork,
  compact,
  footer,
  scrollRef,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  back?: boolean;
  /** Replaces the default "leave this screen" back behaviour. */
  onBack?: () => void;
  testID?: string;
  artwork?: ReliefArtworkKind;
  compact?: boolean;
  footer?: ReactNode;
  scrollRef?: RefObject<ScrollView | null>;
}) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/welcome'));
  return (
    <KeyboardAvoidingView
      testID={testID}
      style={{ flex: 1, backgroundColor: colors.card }}
      behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}
    >
      {back ? (
        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 12 }}>
          <RNRButton
            variant="ghost"
            size="icon"
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={onBack ?? leave}
            className="h-12 w-12 self-start rounded-full border-0 active:bg-muted"
          >
            <Icon name="back" size={24} />
          </RNRButton>
        </View>
      ) : null}
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: compact ? 'flex-start' : 'center',
          paddingHorizontal: 24,
          paddingTop: back ? (compact ? 0 : 16) : insets.top + 40,
          paddingBottom: footer ? 24 : insets.bottom + 40,
        }}
      >
        <View className="w-full max-w-[420px] gap-5 self-center">
          <View className={cn('items-center pb-1', compact ? 'gap-1' : 'gap-2')}>
            <Reveal index={0}>
              {artwork ? (
                <Floating>
                  <ReliefArtwork kind={artwork} width={210} />
                </Floating>
              ) : (
                <AuthBrand size={compact ? 64 : 112} />
              )}
            </Reveal>
            <Reveal index={1}>
              <RNRText
                role="heading"
                className="text-center font-display text-[26px] leading-[32px] text-text"
                accessibilityRole="header"
              >
                {title}
              </RNRText>
            </Reveal>
            {subtitle ? (
              <Reveal index={2}>
                <Text
                  variant="body"
                  tone="secondary"
                  className="max-w-[340px] text-center leading-6"
                >
                  {subtitle}
                </Text>
              </Reveal>
            ) : null}
          </View>
          {Children.toArray(children).map((child, i) => (
            <Reveal key={isValidElement(child) ? child.key : i} index={3 + i}>
              {child}
            </Reveal>
          ))}
        </View>
      </ScrollView>
      {footer ? (
        <View
          className="border-t border-border bg-card px-6 pt-3 shadow-hard-4"
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        >
          <View className="w-full max-w-[420px] flex-row gap-3 self-center">{footer}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

export function AuthButton({ className, ...props }: ButtonProps) {
  return <Button {...props} className={cn('min-h-[54px] rounded-2xl', className)} />;
}

export function AuthTextField<T extends FieldValues>(props: ControlledTextFieldProps<T>) {
  return <ControlledTextField {...props} fieldClassName="min-h-[52px] rounded-input" />;
}

/** "── or ──" separator between the form and social sign-in. */
export function AuthDivider({ label }: { label: string }) {
  return (
    <View className="flex-row items-center gap-3">
      <Separator className="flex-1" />
      <Text variant="footnote" tone="secondary">
        {label}
      </Text>
      <Separator className="flex-1" />
    </View>
  );
}

/** "New here? Create an account" footer row with a React Native Reusables link button. */
export function AuthFooterLink({
  prompt,
  label,
  onPress,
  className,
}: {
  prompt: string;
  label: string;
  onPress: () => void;
  className?: string;
}) {
  return (
    <View className={cn('flex-row flex-wrap items-center justify-center gap-1', className)}>
      <Text variant="footnote" tone="secondary">
        {prompt}
      </Text>
      <RNRButton
        variant="link"
        onPress={onPress}
        accessibilityRole="link"
        className="h-auto min-h-12 justify-center border-0 px-1"
      >
        <RNRText className="font-semibold text-[14px] leading-5 text-primary">{label}</RNRText>
      </RNRButton>
    </View>
  );
}
