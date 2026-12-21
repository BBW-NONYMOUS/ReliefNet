import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AppHeader } from '@/components/domain';
import {
  Button,
  ChipGroup,
  EmptyState,
  QueryView,
  Screen,
  SkeletonRow,
  Text,
} from '@/components/ui';
import { areaTarget, useDonationDraft } from '@/features/donor/donation';
import { ProgressNote, PurokCard } from '@/features/donor/give';
import { useBarangayPuroks } from '@/features/donor/hooks';
import { categoryShort } from '@/features/shared/labels';
import { useT } from '@/i18n';
import { NEED_CATEGORIES, type RequestCategory } from '@/types/domain';

type Category = 'all' | RequestCategory;
type UrgencyFilter = 'any' | 'urgent' | 'life_threatening';

/** Give, step 2: all puroks of the chosen barangay (paged), with their verified needs. */
export default function GivePuroks() {
  const { t } = useT();
  const { barangayId, name } = useLocalSearchParams<{ barangayId: string; name?: string }>();
  const [category, setCategory] = useState<Category>('all');
  const [urgency, setUrgency] = useState<UrgencyFilter>('any');
  const filters = {
    category: category === 'all' ? null : category,
    urgency: urgency === 'any' ? null : urgency,
  };
  const puroks = useBarangayPuroks(barangayId, filters);

  const pages = puroks.data?.pages ?? [];
  const list = pages.flatMap((p) => p.data);
  const meta = pages[pages.length - 1]?.meta;
  const barangayName = meta?.barangay.name ?? name ?? '';
  const filtered = Boolean(filters.category || filters.urgency);

  const giveToBarangay = () => {
    useDonationDraft.getState().beginTarget(areaTarget({ id: barangayId, name: barangayName }));
    router.push('/donor/donate/type');
  };

  return (
    <Screen
      header={<AppHeader title={t('give.purokTitle', { name: barangayName })} />}
      refreshing={puroks.isRefetching && !puroks.isFetchingNextPage}
      onRefresh={() => puroks.refetch()}
      contentClassName="gap-3"
      testID="give-puroks"
    >
      <ChipGroup<Category>
        layout="scroll"
        value={category}
        onChange={setCategory}
        options={[
          { value: 'all', label: t('give.filterAll') },
          ...NEED_CATEGORIES.map((c) => ({ value: c, label: categoryShort(c) })),
        ]}
        testID="give-category-filter"
      />
      <ChipGroup<UrgencyFilter>
        layout="scroll"
        value={urgency}
        onChange={setUrgency}
        options={[
          { value: 'any', label: t('give.allUrgency') },
          { value: 'urgent', label: t('give.urgentOnly') },
          { value: 'life_threatening', label: t('give.lifeOnly') },
        ]}
        testID="give-urgency-filter"
      />
      <QueryView
        query={{ ...puroks, data: puroks.data ? list : undefined }}
        loading={
          <>
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </>
        }
        isEmpty={(rows) => rows.length === 0}
        empty={{ icon: 'pin', tone: 'muted', title: t('give.noPuroks') }}
      >
        {(rows) => (
          <>
            {filtered && rows.every((p) => p.status === 'no_active_needs') ? (
              <EmptyState compact icon="search" tone="muted" title={t('give.noPuroksFiltered')} />
            ) : null}
            {rows.map((p) => (
              <PurokCard
                key={p.id}
                p={p}
                onPress={() =>
                  router.push({
                    pathname: '/donor/give/purok/[purokId]',
                    params: { purokId: p.id, barangayId, name: p.name, barangayName },
                  })
                }
              />
            ))}
            {puroks.hasNextPage ? (
              <Button
                title={t('give.loadMore')}
                variant="secondary"
                loading={puroks.isFetchingNextPage}
                onPress={() => puroks.fetchNextPage()}
                testID="give-load-more"
              />
            ) : meta ? (
              <Text variant="label" tone="secondary" className="text-center">
                {t('give.allLoaded', { count: meta.total })}
              </Text>
            ) : null}
          </>
        )}
      </QueryView>
      {barangayName ? (
        <Button
          title={t('give.giveToBarangay', { name: barangayName })}
          variant="ghost"
          leadingIcon="handHeart"
          onPress={giveToBarangay}
          testID="give-to-barangay"
        />
      ) : null}
      <ProgressNote />
    </Screen>
  );
}
