import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AppHeader } from '@/components/domain';
import {
  Button,
  Card,
  ChipGroup,
  Icon,
  QueryView,
  Screen,
  SkeletonRow,
  StatusBadge,
  Text,
  dialog,
} from '@/components/ui';
import { fetchNeed } from '@/features/donor/api';
import { needTarget, useDonationDraft } from '@/features/donor/donation';
import { useOpenRequests } from '@/features/donor/hooks';
import { categoryShort, membersLabel } from '@/features/shared/labels';
import { useT } from '@/i18n';
import { ApiError } from '@/services/api';
import { queryClient, queryKeys } from '@/services/queryClient';
import { REQUEST_CATEGORIES, type RequestCategory } from '@/types/domain';

type Filter = 'all' | RequestCategory;

export default function OpenRequests() {
  const { t } = useT();
  const [filter, setFilter] = useState<Filter>('all');
  const all = useOpenRequests(null);

  const [checking, setChecking] = useState<string | null>(null);

  // Pledge against this exact request (not just its campaign): load its current
  // open quantity first, since another donor may have covered it.
  const fulfill = async (requestId: string) => {
    if (checking) return;
    setChecking(requestId);
    try {
      const need = await queryClient.fetchQuery({
        queryKey: queryKeys.need(requestId),
        queryFn: () => fetchNeed(requestId),
        staleTime: 0,
      });
      if (!need.eligible) throw new ApiError('notFound', 'gone');
      useDonationDraft.getState().beginTarget(needTarget(need));
      router.push('/donor/donate/type');
    } catch (e) {
      if (e instanceof ApiError && e.kind === 'notFound') {
        dialog.show({
          kind: 'warning',
          title: t('give.needGone'),
          message: t('give.needGoneBody'),
        });
        all.refetch();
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

  return (
    <Screen
      header={<AppHeader title={t('donor.openRequests')} />}
      refreshing={all.isRefetching}
      onRefresh={() => all.refetch()}
      contentClassName="gap-3"
      testID="open-requests"
    >
      <ChipGroup<Filter>
        layout="scroll"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: t('donor.filterAll', { count: all.data?.length ?? 0 }) },
          ...REQUEST_CATEGORIES.map((c) => ({ value: c, label: categoryShort(c) })),
        ]}
      />
      <QueryView
        query={all}
        loading={
          <>
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </>
        }
        isEmpty={(d) => d.filter((r) => filter === 'all' || r.category === filter).length === 0}
        empty={{ icon: 'checkCircle', tone: 'success', title: t('donor.noOpenRequests') }}
      >
        {(list) =>
          list
            .filter((r) => filter === 'all' || r.category === filter)
            .map((r) => (
              <Card key={r.id} className="gap-2" testID={`open-request-${r.code}`}>
                <View className="flex-row items-center justify-between gap-2">
                  <Text variant="callout" weight="semibold" className="flex-1">
                    {`#${r.code} · ${categoryShort(r.category)}`}
                  </Text>
                  <StatusBadge status={r.urgency === 'normal' ? r.status : 'Urgent'} />
                </View>
                <Text variant="footnote" tone="secondary">
                  {[
                    membersLabel(r.householdMembers),
                    r.vulnerableNote,
                    `${r.purokName}, ${t('common.brgy', { name: r.barangayName })}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
                <View className="flex-row gap-2">
                  <Button
                    title={t('donor.fulfill')}
                    size="sm"
                    className="flex-1"
                    loading={checking === r.id}
                    onPress={() => fulfill(r.id)}
                    testID={`fulfill-${r.code}`}
                  />
                  {r.campaignId ? (
                    <Button
                      title={t('common.details')}
                      size="sm"
                      variant="ghost"
                      block={false}
                      onPress={() => router.push(`/donor/campaigns/${r.campaignId}`)}
                    />
                  ) : null}
                </View>
              </Card>
            ))
        }
      </QueryView>
      <View className="flex-row gap-2 pt-1">
        <Icon name="shield" size={16} color="text-secondary" />
        <Text variant="label" tone="secondary" className="flex-1">
          {t('donor.openRequestsPrivacy')}
        </Text>
      </View>
    </Screen>
  );
}
