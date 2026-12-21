import { router } from 'expo-router';
import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/domain';
import { useUnreadCount } from '@/features/notifications/hooks';
import { useT } from '@/i18n';
import { useOutbox } from '@/services/offlineQueue';
import { colors } from '@/theme/tokens';

/**
 * Home · Map · [+ Report] · Requests · Alerts · Profile.
 * The prototype's separate "Report" tab duplicated the raised button, so that
 * slot holds Alerts (notifications) instead. Map sits next to Home so hazards
 * and evacuation centres are one tap away.
 */
export default function ResidentTabs() {
  const { t } = useT();
  const waiting = useOutbox((s) => s.items.length);
  const unread = useUnreadCount();
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
      tabBar={(props) => (
        <TabBar
          {...props}
          tabs={[
            { name: 'index', label: t('nav.home'), icon: 'home' },
            { name: 'map', label: t('nav.map'), icon: 'map' },
            {
              name: 'requests',
              label: t('nav.requests'),
              icon: 'list',
              badge: waiting || undefined,
            },
            { name: 'alerts', label: t('nav.alerts'), icon: 'bell', badge: unread || undefined },
            { name: 'profile', label: t('nav.profile'), icon: 'user' },
          ]}
          centerAfter={2}
          centerAction={{
            label: t('nav.reportAction'),
            shortLabel: t('nav.report'),
            icon: 'plus',
            onPress: () => router.push('/resident/report'),
          }}
        />
      )}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="map" />
      <Tabs.Screen name="requests" />
      <Tabs.Screen name="alerts" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
