import '../../global.css';

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import {
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import * as Sentry from '@sentry/react-native';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { SplashScreen, Stack, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { OfflineBanner } from '@/components/domain/OfflineBanner';
import { GluestackUIProvider } from '@/components/gluestack/gluestack-ui-provider';
import { DialogHost, ToastHost } from '@/components/ui';
import { LaunchSplash } from '@/features/auth/LaunchSplash';
import { useAuthStore } from '@/features/auth/store';
import { useT } from '@/i18n';
import { bootstrapApp, useAppLifecycle } from '@/services/bootstrap';
import {
  OFFLINE_CACHE_MAX_AGE,
  QUERY_CACHE_BUSTER,
  queryClient,
  queryPersister,
} from '@/services/queryClient';
import { colors } from '@/theme/tokens';

bootstrapApp();
SplashScreen.preventAutoHideAsync();

export { ErrorBoundary } from 'expo-router';

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const status = useAuthStore((s) => s.status);
  const cacheOwner = useAuthStore((s) => s.user?.id ?? 'anonymous');
  const ready = (fontsLoaded || Boolean(fontError)) && status !== 'loading';
  const [splashDone, setSplashDone] = useState(false);
  const finishSplash = useCallback(() => setSplashDone(true), []);

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <GluestackUIProvider mode="light">
          <PersistQueryClientProvider
            client={queryClient}
            persistOptions={{
              persister: queryPersister,
              buster: `${QUERY_CACHE_BUSTER}:${cacheOwner}`,
              maxAge: OFFLINE_CACHE_MAX_AGE,
              dehydrateOptions: { shouldDehydrateQuery: (query) => query.state.data !== undefined },
            }}
          >
            <AppNavigator ready={ready && splashDone} />
            <OfflineBanner />
            <ToastHost />
            <DialogHost />
            <StatusBar style={splashDone ? 'dark' : 'light'} />
            {!splashDone ? <LaunchSplash ready={ready} onFinish={finishSplash} /> : null}
          </PersistQueryClientProvider>
        </GluestackUIProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Auth gate. Stack.Protected removes screens whose guard is false, so a
 * signed-out user can only reach (auth) and each role only its own tab set.
 */
function AppNavigator({ ready }: { ready: boolean }) {
  const navigationState = useRootNavigationState();
  useAppLifecycle(ready && Boolean(navigationState?.key));
  useT(); // re-render the tree when the language changes
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);
  const reduced = useReducedMotion();
  if (!ready) return null;

  const authed = status === 'authenticated' && Boolean(user);
  const role = user?.role;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
        // Native push by default; a plain crossfade when the OS asks for reduced motion.
        animation: reduced ? 'fade' : 'default',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Protected guard={!authed}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={authed && role === 'resident'}>
        <Stack.Screen name="resident" />
      </Stack.Protected>
      <Stack.Protected guard={authed && role === 'donor'}>
        <Stack.Screen name="donor" />
      </Stack.Protected>
      <Stack.Protected guard={authed}>
        <Stack.Screen name="(shared)" />
      </Stack.Protected>
    </Stack>
  );
}

export default Sentry.wrap(RootLayout);
