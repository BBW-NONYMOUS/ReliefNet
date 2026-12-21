import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AppHeader } from '@/components/domain';
import { Button, ChipGroup, QueryView, Screen, SkeletonRow, Text, dialog } from '@/components/ui';
import { fetchNeed } from '@/features/donor/api';
import { areaTarget, needTarget, useDonationDraft } from '@/features/donor/donation';
import { NeedCard, ProgressNote } from '@/features/donor/give';
import { usePurokNeeds } from '@/features/donor/hooks';
import { categoryShort } from '@/features/shared/labels';
import { useT } from '@/i18n';
import { ApiError } from '@/services/api';
import { queryKeys } from '@/services/queryClient';
import { NEED_CATEGORIES, type Need, type RequestCategory } from '@/types/domain';

type Category = 'all' | RequestCategory;
type StatusFilter = 'all' | 'open' | 'pledged';

/** Give, step 3: verified needs in one purok of the chosen barangay. */
export default function GivePurokNeeds() {
  const { t } = useT();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{
    purokId: string;
    barangayId?: string;
    name?: string;
    barangayName?: string;
  }>();
  const { purokId } = params;
  const [category, setCategory] = useState<Category>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [checking, setChecking] = useState<string | null>(null);

  const needs = usePurokNeeds(purokId, {
    barangayId: params.barangayId ?? null,
    category: category === 'all' ? null : category,
    status,
  });

  const purok = needs.data?.meta.purok;
  const purokName = purok?.name ?? params.name ?? '';
  const barangayName = purok?.barangayName ?? params.barangayName ?? '';

  // Re-check the need right before starting: another donor may have just covered it.
  const support = async (n: Need) => {
    setChecking(n.id);
    try {
      const fresh = await qc.fetchQuery({
        queryKey: queryKeys.need(n.id),
        queryFn: () => fetchNeed(n.id),
        staleTime: 0,
      });
      if (!fresh.eligible || fresh.purokId !== purokId) throw new ApiError('notFound', 'gone');
      useDonationDraft.getState().beginTarget(needTarget(fresh));
      router.push('/donor/donate/type');
    } catch (e) {
      if (e instanceof ApiError && (e.kind === 'notFound' || e.kind === 'validation')) {
        dialog.show({
          kind: 'warning',
          title: t('give.needGone'),
          message: t('give.needGoneBody'),
        });
        needs.refetch();
      } else {
        dialog.error(
          t('common.errorTitle'),
          e instanceof ApiError ? e.message : t('common.errorBody'),
        );
      }
    } finally {
      setChecking(null);
    }
  };

  const giveToPurok = () => {
    if (!purok) return;
    useDonationDraft
      .getState()
      .beginTarget(
        areaTarget(
          { id: purok.barangayId, name: purok.barangayName },
          { id: purok.id, name: purok.name },
        ),
      );
    router.push('/donor/donate/type');
  };

  return (
    <Screen
      header={<AppHeader title={t('give.needsTitle', { purok: purokName })} />}
      refreshing={needs.isRefetching}
      onRefresh={() => needs.refetch()}
      contentClassName="gap-3"
      testID="give-needs"
    >
      {barangayName ? (
        <Text variant="footnote" tone="secondary">
          {t('give.needsSubtitle', { purok: purokName, barangay: barangayName })}
        </Text>
      ) : null}
      <ChipGroup<Category>
        layout="scroll"
        value={category}
        onChange={setCategory}
        options={[
          { value: 'all', label: t('give.filterAll') },
          ...NEED_CATEGORIES.map((c) => ({ value: c, label: categoryShort(c) })),
        ]}
      />
      <ChipGroup<StatusFilter>
        layout="scroll"
        value={status}
        onChange={setStatus}
        options={[
          { value: 'all', label: t('give.filterAll') },
          { value: 'open', label: t('give.filterOpen') },
          { value: 'pledged', label: t('give.filterPledged') },
        ]}
        testID="give-status-filter"
      />
      <QueryView
        query={{ ...needs, data: needs.data?.data }}
        loading={
          <>
            <SkeletonRow />
            <SkeletonRow />
          </>
        }
        isEmpty={(list) => list.length === 0}
        empty={{
          icon: 'checkCircle',
          tone: 'success',
          title: t('give.noNeeds'),
          body: t('give.noNeedsBody'),
        }}
      >
        {(list) =>
          list.map((n) => (
            <NeedCard
              key={n.id}
              n={n}
              onSupport={() => {
                if (!checking) support(n);
              }}
            />
          ))
        }
      </QueryView>
      {purok ? (
        <Button
          title={t('give.giveToPurok', { name: purok.name.replace(/^purok\s+/i, '') })}
          variant="secondary"
          leadingIcon="handHeart"
          onPress={giveToPurok}
          testID="give-to-purok"
        />
      ) : null}
      <Text variant="label" tone="secondary">
        {t('give.pledgeNotDelivered')}
      </Text>
      <ProgressNote />
    </Screen>
  );
}
