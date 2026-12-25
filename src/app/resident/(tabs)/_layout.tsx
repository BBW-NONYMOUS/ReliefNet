import { router } from 'expo-router';
import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/domain';
import { useUnreadCount } from '@/features/notifications/hooks';
import { useT } from '@/i18n';
import { useOutbox } from '@/services/offlineQueue';
import { colors } from '@/theme/tokens';

/**
 * Home · Requests · [+ Report] · Alerts · Profile.
 * The prototype's separate "Report" tab duplicated the raised button, so that
 * slot holds Alerts (notifications) instead. There is no Map tab: the Report
 * screen is the area map, with the report form floating over it.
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
      <Tabs.Screen name="requests" />
      <Tabs.Screen name="alerts" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
