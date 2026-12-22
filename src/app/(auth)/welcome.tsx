import { router } from 'expo-router';
import { View } from 'react-native';

import { WelcomeScreen } from '@/components/reacticx/blocks/welcome-v1';
import { Icon, Text } from '@/components/ui';
import { AuthBrand, AuthButton } from '@/features/auth/AuthScreen';
import { useAuthStore } from '@/features/auth/store';
import { useT } from '@/i18n';
import { AnimatedView, useEnter } from '@/lib/motion';

/**
 * Reacticx welcome-v1: a Skia shader mesh in RELIEFNET blues (with a warm amber
 * glow) carrying the logo, over a sheet with the name, tagline and the two
 * ways in.
 */
export default function Welcome() {
  const { t } = useT();
  const expired = useAuthStore((s) => s.expired);
  const entering = useEnter(1);

  return (
    <WelcomeScreen
      testID="welcome-screen"
      title={t('common.appName')}
      subtitle={t('auth.welcomeTagline')}
      gradientRatio={0.5}
      logo={<AuthBrand size={120} inverse />}
    >
      <AnimatedView entering={entering} className="gap-3">
        {expired ? (
          <View
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            className="flex-row items-center gap-2.5 rounded-lg bg-primary-light px-3.5 py-3"
          >
            <Icon name="lock" size={18} color="primary" />
            <Text variant="label" className="flex-1">
              {t('auth.sessionExpired')}
            </Text>
          </View>
        ) : null}
        <AuthButton
          title={t('auth.logIn')}
          onPress={() => router.push('/login')}
          testID="welcome-login"
        />
        <AuthButton
          title={t('auth.createAccount')}
          variant="ghost"
          className="border-primary"
          onPress={() => router.push('/register')}
          testID="welcome-register"
        />
      </AnimatedView>
    </WelcomeScreen>
  );
}
