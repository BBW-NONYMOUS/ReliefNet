import { router } from 'expo-router';

import { Alert, AlertIcon, AlertText } from '@/components/gluestack/alert';
import { LockIcon } from '@/components/gluestack/icon';
import { VStack } from '@/components/gluestack/vstack';
import { AuthButton, AuthScreen } from '@/features/auth/AuthScreen';
import { useAuthStore } from '@/features/auth/store';
import { useT } from '@/i18n';

export default function Welcome() {
  const { t } = useT();
  const expired = useAuthStore((s) => s.expired);
  return (
    <AuthScreen
      title={t('common.appName')}
      subtitle={t('auth.welcomeTagline')}
      back={false}
      testID="welcome-screen"
      artwork="community"
    >
      {expired ? (
        <Alert
          variant="default"
          className="rounded-lg bg-primary-light"
          accessibilityLiveRegion="polite"
        >
          <AlertIcon as={LockIcon} className="text-primary" />
          <AlertText className="text-[13px] leading-[18px] text-text">
            {t('auth.sessionExpired')}
          </AlertText>
        </Alert>
      ) : null}
      <VStack space="md" className="pt-2">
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
      </VStack>
    </AuthScreen>
  );
}
