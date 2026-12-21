import { router } from 'expo-router';
import { useState } from 'react';

import { AppHeader } from '@/components/domain';
import { QueryView, Screen, SearchBar, SkeletonRow, Text } from '@/components/ui';
import { BarangayCard, ProgressNote } from '@/features/donor/give';
import { useDonorBarangays } from '@/features/donor/hooks';
import { useT } from '@/i18n';

/** Give, step 1: every barangay with its verified needs, those needing help first. */
export default function GiveBarangays() {
  const { t } = useT();
  const [search, setSearch] = useState('');
  const barangays = useDonorBarangays(search);

  return (
    <Screen
      header={<AppHeader title={t('give.title')} />}
      refreshing={barangays.isRefetching}
      onRefresh={() => barangays.refetch()}
      contentClassName="gap-3"
      testID="give-barangays"
    >
      <Text variant="footnote" tone="secondary">
        {t('give.intro')}
      </Text>
      <SearchBar
        value={search}
        onChangeText={setSearch}
        placeholder={t('give.searchBarangay')}
        testID="give-barangay-search"
      />
      <QueryView
        query={barangays}
        loading={
          <>
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </>
        }
        isEmpty={(list) => list.length === 0}
        empty={{
          icon: 'search',
          tone: 'muted',
          title: t('give.noBarangays'),
          body: t('give.noBarangaysBody'),
        }}
      >
        {(list) =>
          list.map((b) => (
            <BarangayCard
              key={b.id}
              b={b}
              onPress={() =>
                router.push({
                  pathname: '/donor/give/[barangayId]',
                  params: { barangayId: b.id, name: b.name },
                })
              }
            />
          ))
        }
      </QueryView>
      <ProgressNote />
    </Screen>
  );
}
