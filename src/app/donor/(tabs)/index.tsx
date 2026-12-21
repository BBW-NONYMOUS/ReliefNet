import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import { BrandHeader, CategoryGrid, StatCard } from '@/components/domain';
import { ReliefHero } from '@/components/domain/ReliefHero';
import { HStack } from '@/components/gluestack/hstack';
import { Spinner } from '@/components/gluestack/spinner';
import { VStack } from '@/components/gluestack/vstack';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  ListItem,
  ProgressBar,
  QueryView,
  Screen,
  SearchBar,
  SectionHeader,
  Skeleton,
  SkeletonCard,
  SkeletonRow,
  StatusBadge,
  Text,
} from '@/components/ui';
import { useUserPlace } from '@/features/auth/hooks';
import { useUser } from '@/features/auth/store';
import { donationSummary } from '@/features/donor/DonationCard';
import { DonorCampaignCard, OpenRequestItem } from '@/features/donor/components';
import {
  useCampaigns,
  useImpact,
  useMyDonations,
  useOpenRequests,
  useSearch,
} from '@/features/donor/hooks';
import { useUnreadCount } from '@/features/notifications/hooks';
import { donationBadge, partOfDayGreeting } from '@/features/shared/labels';
import { useT } from '@/i18n';
import { formatPHPCompact, formatPHPWhole, formatShortDate } from '@/lib/format';
import { colors } from '@/theme/tokens';
import type { Campaign } from '@/types/domain';

type Filter = 'all' | 'flood' | 'fire' | 'typhoon' | 'medical';

export default function DonorHome() {
  const { t } = useT();
  const user = useUser();
  const { barangay } = useUserPlace();
  const unread = useUnreadCount();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const category = filter === 'all' ? null : filter;
  const featured = useCampaigns({ sort: 'urgency', category: null });
  const campaigns = useCampaigns({ sort: 'urgency', category });
  const requests = useOpenRequests(filter === 'medical' ? 'medical' : null);
  const impact = useImpact();
  const donations = useMyDonations();
  const search = useSearch(query);
  const searching = query.trim().length >= 2;

  const refresh = () => {
    featured.refetch();
    campaigns.refetch();
    requests.refetch();
    impact.refetch();
    donations.refetch();
  };

  return (
    <Screen
      hero={
        <BrandHeader
          eyebrow={partOfDayGreeting()}
          title={user?.fullName ?? ''}
          subtitle={barangay ? `Brgy. ${barangay.name}` : t('greeting.donorSubtitle')}
          leading={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('profile.title')}
              onPress={() => router.navigate('/donor/profile')}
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
            onPress: () => router.navigate('/donor/alerts'),
            testID: 'header-bell',
          }}
        />
      }
      refreshing={campaigns.isRefetching || requests.isRefetching}
      onRefresh={refresh}
      tabBarInset
      contentClassName="gap-5"
      testID="donor-home"
    >
      {/* The first card overlaps the blue band, so it always renders a surface:
          the top campaign, a skeleton while loading, else the illustrated intro. */}
      {searching ? null : featured.data?.[0] ? (
        <ActiveResponseCard c={featured.data[0]} />
      ) : featured.isPending ? (
        <View className="rounded-card border border-border bg-card p-4">
          <Skeleton height={180} radius={8} />
        </View>
      ) : (
        <ReliefHero
          artwork="donor"
          title={t('visuals.donorTitle')}
          body={t('visuals.donorBody')}
          action={{ label: t('give.entry'), onPress: () => router.push('/donor/give') }}
        />
      )}

      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder={t('donor.searchPlaceholder')}
        testID="donor-search"
      />

      {searching ? (
        <VStack space="md">
          <SectionHeader title={t('donor.searchResults')} />
          {search.isFetching && !search.data ? (
            <Spinner color={colors.primary} />
          ) : search.data && (search.data.campaigns.length || search.data.requests.length) ? (
            <>
              {search.data.campaigns.length ? (
                <SectionHeader title={t('donor.campaignsHeading')} className="pt-1" />
              ) : null}
              {search.data.campaigns.map((c) => (
                <DonorCampaignCard key={c.id} c={c} layout="vertical" />
              ))}
              {search.data.requests.length ? (
                <SectionHeader title={t('donor.requestsHeading')} className="pt-1" />
              ) : null}
              {search.data.requests.map((r) => (
                <OpenRequestItem key={r.id} r={r} />
              ))}
            </>
          ) : search.isError ? (
            <EmptyState
              icon="offline"
              tone="muted"
              compact
              title={t('common.errorTitle')}
              body={t('common.errorBody')}
            />
          ) : (
            <EmptyState
              icon="search"
              tone="muted"
              compact
              title={t('common.noResults', { query: query.trim() })}
            />
          )}
        </VStack>
      ) : (
        <>
          <VStack space="md">
            <SectionHeader
              title={t('donor.yourDonations')}
              action={{
                label: t('common.seeAll'),
                onPress: () => router.navigate('/donor/tracking'),
              }}
            />
            <QueryView
              query={donations}
              loading={
                <>
                  <SkeletonRow />
                  <SkeletonRow />
                </>
              }
              isEmpty={(d) => d.length === 0}
              empty={{
                icon: 'heart',
                compact: true,
                title: t('donor.noActive'),
                action: {
                  label: t('give.entry'),
                  icon: 'pin',
                  onPress: () => router.push('/donor/give'),
                },
              }}
            >
              {(list) => (
                <VStack space="sm" testID="home-donations">
                  {list.slice(0, 3).map((d) => {
                    const badge = donationBadge(d);
                    return (
                      <ListItem
                        key={d.id}
                        icon={d.cashAmount && !d.items.length ? 'wallet' : 'food'}
                        title={donationSummary(d)}
                        subtitle={`${d.code} · ${formatShortDate(d.createdAt)}`}
                        status={badge.status}
                        statusLabel={badge.label}
                        onPress={() => router.push(`/donor/donations/${d.id}`)}
                        testID={`home-donation-${d.code}`}
                      />
                    );
                  })}
                </VStack>
              )}
            </QueryView>
          </VStack>

          <ListItem
            icon="pin"
            iconTint="primary"
            title={t('give.title')}
            subtitle={t('give.intro')}
            chevron
            onPress={() => router.push('/donor/give')}
            testID="donor-give-entry"
          />

          <CategoryGrid
            selectable
            testID="donor-filters"
            items={[
              {
                key: 'flood',
                label: t('donor.catFlood'),
                icon: 'flood',
                tone: 'danger',
                selected: filter === 'flood',
                onPress: () => setFilter(filter === 'flood' ? 'all' : 'flood'),
              },
              {
                key: 'fire',
                label: t('donor.catFire'),
                icon: 'fire',
                tone: 'warning',
                selected: filter === 'fire',
                onPress: () => setFilter(filter === 'fire' ? 'all' : 'fire'),
              },
              {
                key: 'typhoon',
                label: t('donor.catTyphoon'),
                icon: 'typhoon',
                selected: filter === 'typhoon',
                onPress: () => setFilter(filter === 'typhoon' ? 'all' : 'typhoon'),
              },
              {
                key: 'medical',
                label: t('donor.catMedical'),
                icon: 'medical',
                tone: 'success',
                selected: filter === 'medical',
                onPress: () => setFilter(filter === 'medical' ? 'all' : 'medical'),
              },
              {
                key: 'all',
                label: t('donor.catAll'),
                icon: 'grid',
                selected: filter === 'all',
                onPress: () => setFilter('all'),
              },
            ]}
          />

          <VStack space="md">
            <SectionHeader title={t('donor.urgentNow')} />
            <QueryView
              query={campaigns}
              loading={
                <HStack space="md">
                  <SkeletonCard />
                  <SkeletonCard />
                </HStack>
              }
              isEmpty={(d) => d.length === 0}
              empty={{
                icon: 'search',
                tone: 'muted',
                compact: true,
                title: t('donor.noCampaigns'),
              }}
            >
              {(list) => (
                <FlatList
                  horizontal
                  data={list}
                  keyExtractor={(c) => c.id}
                  showsHorizontalScrollIndicator={false}
                  className="-mx-4"
                  contentContainerClassName="gap-3 px-4 pb-1"
                  renderItem={({ item }) => <DonorCampaignCard c={item} />}
                />
              )}
            </QueryView>
          </VStack>

          <VStack space="md">
            <SectionHeader
              title={t('donor.reliefNeeded')}
              action={{
                label: t('common.seeAll'),
                onPress: () => router.push('/donor/open-requests'),
              }}
            />
            <QueryView
              query={requests}
              loading={
                <>
                  <SkeletonRow />
                  <SkeletonRow />
                </>
              }
              isEmpty={(d) => d.length === 0}
              empty={{
                icon: 'checkCircle',
                tone: 'success',
                compact: true,
                title: t('donor.noOpenRequests'),
              }}
            >
              {(list) => list.slice(0, 3).map((r) => <OpenRequestItem key={r.id} r={r} />)}
            </QueryView>
          </VStack>

          <VStack space="md">
            <SectionHeader title={t('donor.yourImpact')} />
            <QueryView
              query={impact}
              loading={
                <HStack space="sm">
                  {[0, 1, 2].map((i) => (
                    <View key={i} className="flex-1">
                      <Skeleton height={72} radius={12} />
                    </View>
                  ))}
                </HStack>
              }
            >
              {(i) => (
                <HStack space="sm" testID="impact-stats">
                  <StatCard value={String(i.donations)} label={t('donor.statDonations')} />
                  <StatCard value={String(i.familiesHelped)} label={t('donor.statFamilies')} />
                  <StatCard value={formatPHPCompact(i.totalGiven)} label={t('donor.statGiven')} />
                </HStack>
              )}
            </QueryView>
          </VStack>
        </>
      )}
    </Screen>
  );
}

/** The most urgent campaign, overlapping the blue band: status, progress, amber CTA. */
function ActiveResponseCard({ c }: { c: Campaign }) {
  const { t } = useT();
  const progress = c.goalAmount
    ? c.raisedAmount / c.goalAmount
    : c.householdsAffected
      ? c.householdsServed / c.householdsAffected
      : 0;
  const progressText = c.goalAmount
    ? `${formatPHPWhole(c.raisedAmount)} / ${formatPHPWhole(c.goalAmount)}`
    : t('donor.servedOf', { served: c.householdsServed, total: c.householdsAffected });
  return (
    <Card testID="active-response" onPress={() => router.push(`/donor/campaigns/${c.id}`)}>
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-1 gap-0.5">
          <Text variant="label" weight="semibold" tone="secondary">
            {t('donor.activeResponse')}
          </Text>
          <Text variant="headline" display numberOfLines={2}>
            {c.title}
          </Text>
          {c.subtitle ? (
            <Text variant="footnote" tone="secondary" numberOfLines={1}>
              {c.subtitle}
            </Text>
          ) : null}
        </View>
        <StatusBadge status={c.status} />
      </View>
      <View className="gap-1.5">
        <View className="flex-row justify-between gap-2">
          <Text variant="footnote" tone="secondary" className="flex-1" numberOfLines={1}>
            {c.goalAmount ? t('donor.raisedSoFar') : t('donor.served')}
          </Text>
          <Text variant="footnote" weight="bold" style={{ fontVariant: ['tabular-nums'] }}>
            {progressText}
          </Text>
        </View>
        <ProgressBar value={progress} size="md" accessibilityLabel={progressText} />
      </View>
      <Button
        title={t('donor.donateNow')}
        variant="cta"
        leadingIcon="heart"
        onPress={() => router.push(`/donor/campaigns/${c.id}`)}
        testID="active-response-donate"
      />
    </Card>
  );
}
