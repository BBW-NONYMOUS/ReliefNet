import { router } from 'expo-router';
import { FlatList, Pressable, View } from 'react-native';

import { AlertBanner, BrandHeader, CampaignCard, CategoryGrid } from '@/components/domain';
import { ReliefHero } from '@/components/domain/ReliefHero';
import { HStack } from '@/components/gluestack/hstack';
import { VStack } from '@/components/gluestack/vstack';
import {
  Avatar,
  EmptyState,
  ListItem,
  QueryView,
  Screen,
  SectionHeader,
  Skeleton,
  SkeletonCard,
  SkeletonRow,
  toast,
} from '@/components/ui';
import { useUserPlace } from '@/features/auth/hooks';
import { useUser } from '@/features/auth/store';
import { useCampaigns } from '@/features/donor/hooks';
import { useUnreadCount } from '@/features/notifications/hooks';
import { useAlerts, useMarkSafe, useMyIncidents, useMyRequests } from '@/features/resident/hooks';
import {
  categoryShort,
  incidentIcon,
  membersLabel,
  partOfDayGreeting,
} from '@/features/shared/labels';
import { useT } from '@/i18n';
import { formatRelative, formatShortDate, formatTime } from '@/lib/format';
import { useOutbox } from '@/services/offlineQueue';

export default function ResidentHome() {
  const { t } = useT();
  const user = useUser();
  const { barangay, purokName } = useUserPlace();
  const unread = useUnreadCount();
  const alerts = useAlerts();
  const markSafe = useMarkSafe();
  const campaigns = useCampaigns({ purokId: user?.purokId });
  const requests = useMyRequests();
  const incidents = useMyIncidents();
  const waiting = useOutbox((s) => s.items);

  const refreshing = alerts.isRefetching || campaigns.isRefetching || requests.isRefetching;
  const refresh = () => {
    alerts.refetch();
    campaigns.refetch();
    requests.refetch();
    incidents.refetch();
  };

  const activity = [
    ...(requests.data ?? []).map((r) => ({
      key: r.id,
      at: r.createdAt,
      el: (
        <ListItem
          key={r.id}
          icon="heart"
          title={`${t('resident.requestNo', { code: r.code })}`}
          subtitle={t('resident.requestSummary', {
            category: categoryShort(r.category),
            members: membersLabel(r.householdMembers),
            date: formatShortDate(r.createdAt),
          })}
          status={r.status}
          onPress={() => router.push(`/resident/requests/${r.id}`)}
        />
      ),
    })),
    ...(incidents.data ?? []).map((i) => ({
      key: i.id,
      at: i.createdAt,
      el: (
        <ListItem
          key={i.id}
          icon={incidentIcon[i.type]}
          iconTint="danger"
          title={`${t('resident.incidentNo', { code: i.code })} · ${i.title}`}
          subtitle={t('resident.incidentSummary', {
            location: i.location.label,
            photos: i.photos.length,
          })}
          status={i.status}
          onPress={() => router.push(`/resident/incidents/${i.id}`)}
        />
      ),
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 3);

  return (
    <Screen
      hero={
        <BrandHeader
          eyebrow={partOfDayGreeting()}
          title={user?.fullName ?? ''}
          subtitle={
            purokName && barangay
              ? t('greeting.location', { purok: purokName, barangay: barangay.name })
              : undefined
          }
          leading={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('profile.title')}
              onPress={() => router.navigate('/resident/profile')}
              hitSlop={4}
            >
              <Avatar name={user?.fullName ?? ''} uri={user?.avatarUrl} size={44} ring />
            </Pressable>
          }
          action={{
            icon: 'bell',
            label: unread
              ? `${t('common.notifications')}, ${unread} ${t('common.unread')}`
              : t('common.notifications'),
            dot: Boolean(unread),
            onPress: () => router.navigate('/resident/alerts'),
            testID: 'header-bell',
          }}
        />
      }
      refreshing={refreshing}
      onRefresh={refresh}
      tabBarInset
      contentClassName="gap-5"
      testID="resident-home"
    >
      {/* Active alert for my purok. It overlaps the blue band, so the quiet
          states (loading, all clear, error) sit on a white card. */}
      <View
        className={alerts.data?.length ? undefined : 'rounded-card border border-border bg-card'}
      >
        <QueryView
          query={alerts}
          loading={
            <View className="p-4">
              <Skeleton height={148} radius={8} />
            </View>
          }
          isEmpty={(d) => d.length === 0}
          empty={{
            icon: 'shield',
            tone: 'success',
            compact: true,
            title: t('resident.noAlerts', { purok: purokName || t('common.purok') }),
            body: t('resident.noAlertsBody'),
          }}
        >
          {(list) => (
            <VStack space="md">
              {list.map((a) => (
                <AlertBanner
                  key={a.id}
                  testID="alert-banner"
                  title={t('resident.activeAlert', { title: a.title })}
                  time={formatRelative(a.issuedAt)}
                  message={a.message}
                  image={`illustration:${a.type === 'fire' ? 'fire' : 'flood'}`}
                  onPress={() =>
                    a.incidentId
                      ? router.push(`/resident/incidents/${a.incidentId}`)
                      : router.push('/resident/evacuation')
                  }
                  actions={[
                    {
                      label: t('resident.viewDetails'),
                      onPress: () =>
                        a.incidentId
                          ? router.push(`/resident/incidents/${a.incidentId}`)
                          : router.push('/resident/evacuation'),
                    },
                    {
                      label: a.markedSafe ? t('resident.markedSafe') : t('resident.imSafe'),
                      selected: a.markedSafe,
                      onPress: () => {
                        if (a.markedSafe) return;
                        markSafe.mutate(a.id, {
                          onSuccess: () => toast.success(t('resident.markedSafeToast')),
                        });
                      },
                    },
                  ]}
                />
              ))}
            </VStack>
          )}
        </QueryView>
      </View>

      <CategoryGrid
        testID="resident-shortcuts"
        items={[
          {
            key: 'report',
            label: t('resident.tileReport'),
            icon: 'alert',
            tone: 'danger',
            onPress: () => router.push('/resident/report'),
          },
          {
            key: 'request',
            label: t('resident.tileRequest'),
            icon: 'heart',
            onPress: () => router.push('/resident/request'),
          },
          {
            key: 'mine',
            label: t('resident.tileMyRequests'),
            icon: 'list',
            tone: 'success',
            onPress: () => router.navigate('/resident/requests'),
          },
          {
            key: 'evac',
            label: t('resident.tileEvacuation'),
            icon: 'pin',
            tone: 'warning',
            onPress: () => router.push('/resident/evacuation'),
          },
        ]}
      />

      <VStack space="md">
        <ReliefHero
          artwork="shelter"
          title={t('visuals.residentTitle')}
          body={t('visuals.residentBody')}
          action={{
            label: t('resident.tileRequest'),
            onPress: () => router.push('/resident/request'),
          }}
        />
        <SectionHeader title={t('resident.reliefForPurok')} />
        <QueryView
          query={campaigns}
          loading={
            <HStack space="md">
              <SkeletonCard />
              <SkeletonCard />
            </HStack>
          }
          isEmpty={(d) => d.length === 0}
          empty={{ icon: 'food', compact: true, title: t('resident.noCampaigns') }}
        >
          {(list) => (
            <FlatList
              horizontal
              data={list}
              keyExtractor={(c) => c.id}
              showsHorizontalScrollIndicator={false}
              className="-mx-4"
              contentContainerClassName="gap-3 px-4 pb-1"
              renderItem={({ item: c }) => (
                <CampaignCard
                  layout="horizontal"
                  title={c.title}
                  subtitle={c.subtitle}
                  coverImage={c.coverImage}
                  coverBlurhash={c.coverBlurhash}
                  status={c.status}
                  progress={c.householdsAffected ? c.householdsServed / c.householdsAffected : 0}
                  metaLeft={t('resident.householdsServed', {
                    served: c.householdsServed,
                    total: c.householdsAffected,
                  })}
                  metaRight={
                    c.nextDistributionAt
                      ? t('resident.servedAt', { when: formatTime(c.nextDistributionAt) })
                      : t('resident.servedNoDate')
                  }
                  onPress={() => router.push(`/resident/incidents/${c.incidentId}`)}
                />
              )}
            />
          )}
        </QueryView>
      </VStack>

      <VStack space="md">
        <SectionHeader
          title={t('resident.recentActivity')}
          action={{
            label: t('common.seeAll'),
            onPress: () => router.navigate('/resident/requests'),
          }}
        />
        {waiting.map((w) => (
          <ListItem
            key={w.id}
            icon="hourglass"
            iconTint="muted"
            title={w.summary}
            subtitle={t('resident.waitingBody')}
            status="Waiting"
            onPress={() => router.navigate('/resident/requests')}
          />
        ))}
        {requests.isPending && incidents.isPending ? (
          <>
            <SkeletonRow />
            <SkeletonRow />
          </>
        ) : activity.length ? (
          activity.map((a) => a.el)
        ) : waiting.length === 0 ? (
          <EmptyState icon="list" tone="muted" compact title={t('resident.noActivity')} />
        ) : null}
      </VStack>
    </Screen>
  );
}
