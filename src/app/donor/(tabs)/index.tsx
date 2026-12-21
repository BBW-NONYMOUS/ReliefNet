import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';

import { AppHeader, CategoryGrid, StatCard } from '@/components/domain';
import { ReliefHero } from '@/components/domain/ReliefHero';
import { HStack } from '@/components/gluestack/hstack';
import { Spinner } from '@/components/gluestack/spinner';
import { VStack } from '@/components/gluestack/vstack';
import {
  EmptyState,
  ListItem,
  QueryView,
  Screen,
  SearchBar,
  SectionHeader,
  Skeleton,
  SkeletonCard,
  SkeletonRow,
} from '@/components/ui';
import { useUser } from '@/features/auth/store';
import { DonorCampaignCard, OpenRequestItem } from '@/features/donor/components';
import { useCampaigns, useImpact, useOpenRequests, useSearch } from '@/features/donor/hooks';
import { useUnreadCount } from '@/features/notifications/hooks';
import { firstName } from '@/features/shared/labels';
import { useT } from '@/i18n';
import { formatPHPCompact } from '@/lib/format';
import { colors } from '@/theme/tokens';

type Filter = 'all' | 'flood' | 'fire' | 'typhoon' | 'medical';

export default function DonorHome() {
  const { t } = useT();
  const user = useUser();
  const unread = useUnreadCount();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const category = filter === 'all' ? null : filter;
  const campaigns = useCampaigns({ sort: 'urgency', category });
  const requests = useOpenRequests(filter === 'medical' ? 'medical' : null);
  const impact = useImpact();
  const search = useSearch(query);
  const searching = query.trim().length >= 2;

  const refresh = () => {
    campaigns.refetch();
    requests.refetch();
    impact.refetch();
  };

  return (
    <Screen
      header={
        <AppHeader
          variant="greeting"
          title={t('greeting.hello', { name: firstName(user?.fullName) })}
          subtitle={t('greeting.donorSubtitle')}
          name={user?.fullName ?? ''}
          avatarUrl={user?.avatarUrl}
          unread={unread}
          onAvatarPress={() => router.navigate('/donor/profile')}
          onBellPress={() => router.navigate('/donor/alerts')}
        />
      }
      refreshing={campaigns.isRefetching || requests.isRefetching}
      onRefresh={refresh}
      tabBarInset
      contentClassName="gap-5"
      testID="donor-home"
    >
      {!searching ? (
        <ReliefHero
          artwork="donor"
          title={t('visuals.donorTitle')}
          body={t('visuals.donorBody')}
          action={{
            label: t('give.entry'),
            onPress: () => router.push('/donor/give'),
          }}
        />
      ) : null}
      {!searching ? (
        <ListItem
          icon="pin"
          iconTint="primary"
          title={t('give.title')}
          subtitle={t('give.intro')}
          chevron
          onPress={() => router.push('/donor/give')}
          testID="donor-give-entry"
        />
      ) : null}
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
                  <StatCard
                    variant="primary"
                    value={String(i.donations)}
                    label={t('donor.statDonations')}
                  />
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
