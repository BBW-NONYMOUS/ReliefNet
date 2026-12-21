import { router } from 'expo-router';

import { AppHeader } from '@/components/domain';
import { EmptyState, Screen } from '@/components/ui';
import { t } from '@/i18n';

export default function NotFound() {
  return (
    <Screen header={<AppHeader onBack={() => router.replace('/')} />}>
      <EmptyState
        icon="search"
        title={t('common.errorTitle')}
        body={t('common.errorBody')}
        action={{ label: t('nav.home'), icon: 'home', onPress: () => router.replace('/') }}
      />
    </Screen>
  );
}
