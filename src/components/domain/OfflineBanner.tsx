import { View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, Text } from '@/components/ui';
import { useAuthStore } from '@/features/auth/store';
import { t } from '@/i18n';
import { useIsOnline } from '@/services/network';
import { useOutbox } from '@/services/offlineQueue';

/** Thin strip under the status bar whenever NetInfo reports no connection. */
export function OfflineBanner() {
  const online = useIsOnline();
  const insets = useSafeAreaInsets();
  const userId = useAuthStore((s) => s.user?.id);
  const waiting = useOutbox((s) => s.items.filter((i) => i.userId === userId && !i.failed).length);
  const sending = useOutbox((s) => s.sending);
  if (online && !waiting) return null;
  return (
    <Animated.View
      entering={FadeInUp.duration(200)}
      exiting={FadeOutUp.duration(200)}
      className="absolute inset-x-0 top-0 z-50 border-b border-warning/40 bg-warning-light"
      style={{ paddingTop: insets.top }}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      testID="offline-banner"
    >
      <View className="flex-row items-center gap-2.5 px-4 py-2.5">
        <Icon name={online ? 'refresh' : 'offline'} size={20} color="warning-ink" />
        <Text variant="footnote" weight="bold" tone="warning" className="flex-1">
          {!online
            ? t('offline.banner')
            : sending
              ? t('offline.syncing')
              : t('offline.waiting', { count: waiting })}
        </Text>
      </View>
    </Animated.View>
  );
}
