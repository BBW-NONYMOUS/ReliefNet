import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Text } from '@/components/ui';
import { useT } from '@/i18n';
import { AnimatedView, EASE_OUT, useEnter } from '@/lib/motion';
import { colors } from '@/theme/tokens';

import { AuthBrand } from './AuthScreen';

const BREATHE_EASE = Easing.bezier(0.37, 0, 0.63, 1);
const SPLASH_EXIT = FadeOut.duration(280).easing(EASE_OUT);
// Only a slow start earns a spinner; a fast one never flashes it.
const SPINNER_ENTER = FadeIn.duration(250).delay(700);

/** Shows on web and native, and reveals routes only after fonts/session are ready. */
export function LaunchSplash({ ready, onFinish }: { ready: boolean; onFinish: () => void }) {
  const [mountedAt] = useState(Date.now);
  const { t } = useT();
  const reduced = useReducedMotion();
  const titleEnter = useEnter(0, 180);
  const taglineEnter = useEnter(1, 180);

  // Logo: settles in from 90% (450ms), then breathes 1 → 1.04 while we wait.
  const logoScale = useSharedValue(reduced ? 1 : 0.9);
  const logoOpacity = useSharedValue(0);
  useEffect(() => {
    logoOpacity.set(withTiming(1, { duration: 450, easing: EASE_OUT }));
    if (reduced) return;
    logoScale.set(
      withSequence(
        withTiming(1, { duration: 450, easing: EASE_OUT }),
        withDelay(
          150,
          withRepeat(withTiming(1.04, { duration: 1100, easing: BREATHE_EASE }), -1, true),
        ),
      ),
    );
  }, [reduced, logoScale, logoOpacity]);
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.get(),
    transform: [{ scale: logoScale.get() }],
  }));

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(onFinish, Math.max(0, 900 - (Date.now() - mountedAt)));
    return () => clearTimeout(timer);
  }, [ready, onFinish, mountedAt]);

  return (
    <AnimatedView
      testID="launch-splash"
      accessibilityViewIsModal
      exiting={SPLASH_EXIT}
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: colors['primary-dark'],
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        },
      ]}
    >
      {/* Two faint rings behind the mark. */}
      <View
        pointerEvents="none"
        className="absolute h-[560px] w-[560px] rounded-full border border-white/10"
      />
      <View
        pointerEvents="none"
        className="absolute h-[760px] w-[760px] rounded-full border border-white/5"
      />
      <View className="items-center gap-4 px-8">
        <AnimatedView style={logoStyle}>
          <AuthBrand size={160} inverse />
        </AnimatedView>
        <AnimatedView entering={titleEnter}>
          <Text variant="display" display tone="inverse">
            {t('common.appName')}
          </Text>
        </AnimatedView>
        <AnimatedView entering={taglineEnter}>
          <Text variant="subhead" tone="inverseSecondary" className="max-w-[280px] text-center">
            {t('auth.welcomeTagline')}
          </Text>
        </AnimatedView>
        <AnimatedView entering={SPINNER_ENTER} style={{ marginTop: 20 }}>
          <ActivityIndicator
            color={colors.inverse}
            size="small"
            accessibilityLabel={t('common.loading')}
          />
        </AnimatedView>
      </View>
    </AnimatedView>
  );
}
