import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AppHeader } from '@/components/domain';
import { VStack } from '@/components/gluestack/vstack';
import {
  ListItem,
  QueryView,
  Screen,
  SegmentedControl,
  Skeleton,
  SkeletonRow,
} from '@/components/ui';
import { OutboxNotice, RequestCard } from '@/features/resident/components';
import { useMyIncidents, useMyRequests } from '@/features/resident/hooks';
import { categoryShort, incidentIcon } from '@/features/shared/labels';
import { useT } from '@/i18n';
import { formatShortDate } from '@/lib/format';

type Tab = 'assistance' | 'incidents';

export default function MyRequests() {
  const { t } = useT();
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(params.tab ?? 'assistance');
  const [paramTab, setParamTab] = useState(params.tab);
  if (params.tab !== paramTab) {
    setParamTab(params.tab);
    if (params.tab) setTab(params.tab);
  }

  const requests = useMyRequests();
  const incidents = useMyIncidents();
  const active = tab === 'assistance' ? requests : incidents;

  return (
    <Screen
      header={<AppHeader title={t('resident.myRequests')} onBack={null} />}
      refreshing={active.isRefetching}
      onRefresh={() => active.refetch()}
      tabBarInset
      contentClassName="gap-3"
      testID="requests-screen"
    >
      <SegmentedControl<Tab>
        value={tab}
        onChange={setTab}
        segments={[
          { value: 'assistance', label: t('resident.tabAssistance') },
          { value: 'incidents', label: t('resident.tabIncidents') },
        ]}
        testID="requests-tabs"
      />

      <OutboxNotice />

      {tab === 'assistance' ? (
        <QueryView
          query={requests}
          loading={
            <VStack space="md">
              <Skeleton height={280} radius={12} />
              <SkeletonRow />
            </VStack>
          }
          isEmpty={(d) => d.length === 0}
          empty={{
            icon: 'heart',
            title: t('resident.noRequests'),
            body: t('resident.noRequestsBody'),
            action: {
              label: t('resident.requestHelp'),
              icon: 'plus',
              onPress: () => router.push('/resident/request'),
            },
          }}
        >
          {(list) => {
            const open = list.filter((r) => r.status !== 'Completed' && r.status !== 'Rejected');
            const closed = list.filter((r) => r.status === 'Completed' || r.status === 'Rejected');
            return (
              <>
                {open.map((r) => (
                  <RequestCard key={r.id} request={r} />
                ))}
                {closed.map((r) => {
                  const last = r.timeline[r.timeline.length - 1];
                  return (
                    <ListItem
                      key={r.id}
                      icon="heart"
                      iconTint={r.status === 'Rejected' ? 'danger' : 'success'}
                      title={`${t('resident.requestNo', { code: r.code })} · ${categoryShort(r.category)}`}
                      subtitle={
                        r.status === 'Rejected'
                          ? `${formatShortDate(r.createdAt)} · ${r.rejectionReason ?? last?.note ?? ''}`
                          : `${t('resident.completedOn', { date: last?.at ? formatShortDate(last.at) : '' })}${last?.by ? ` · ${last.by}` : ''}`
                      }
                      status={r.status}
                      onPress={() => router.push(`/resident/requests/${r.id}`)}
                    />
                  );
                })}
              </>
            );
          }}
        </QueryView>
      ) : (
        <QueryView
          query={incidents}
          loading={
            <VStack space="md">
              <SkeletonRow />
              <SkeletonRow />
            </VStack>
          }
          isEmpty={(d) => d.length === 0}
          empty={{
            icon: 'alert',
            tone: 'danger',
            title: t('resident.noIncidents'),
            body: t('resident.noIncidentsBody'),
            action: {
              label: t('resident.reportIncident'),
              icon: 'camera',
              onPress: () => router.push('/resident/report'),
            },
          }}
        >
          {(list) =>
            list.map((i) => (
              <ListItem
                key={i.id}
                icon={incidentIcon[i.type]}
                iconTint="danger"
                title={`#${i.code} · ${i.title}`}
                subtitle={`${formatShortDate(i.createdAt)} · ${i.location.label} · ${t('common.households', { count: i.householdsAffected })}`}
                status={i.status}
                onPress={() => router.push(`/resident/incidents/${i.id}`)}
              />
            ))
          }
        </QueryView>
      )}
    </Screen>
  );
}
