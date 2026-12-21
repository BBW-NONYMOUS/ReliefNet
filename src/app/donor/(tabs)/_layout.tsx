import { router } from 'expo-router';
import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/domain';
import { useDonationDraft } from '@/features/donor/donation';
import { useUnreadCount } from '@/features/notifications/hooks';
import { useT } from '@/i18n';
import { colors } from '@/theme/tokens';

/** Home · Tracking · [+ Donate] · Alerts · Profile */
export default function DonorTabs() {
  const { t } = useT();
  const unread = useUnreadCount();
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
      tabBar={(props) => (
        <TabBar
          {...props}
          tabs={[
            { name: 'index', label: t('nav.home'), icon: 'home' },
            { name: 'tracking', label: t('nav.tracking'), icon: 'truck' },
            { name: 'alerts', label: t('nav.alerts'), icon: 'bell', badge: unread || undefined },
            { name: 'profile', label: t('nav.profile'), icon: 'user' },
          ]}
          centerAfter={2}
          centerAction={{
            label: t('nav.donateAction'),
            shortLabel: t('nav.donate'),
            icon: 'heart',
            onPress: () => {
              useDonationDraft.getState().begin(null);
              router.push('/donor/donate/type');
            },
          }}
        />
      )}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="tracking" />
      <Tabs.Screen name="alerts" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
