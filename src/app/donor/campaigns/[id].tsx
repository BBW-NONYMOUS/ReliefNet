import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { AppHeader, CoverImage, StatCard } from '@/components/domain';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  ListItem,
  ProgressBar,
  QueryView,
  Screen,
  SectionHeader,
  Skeleton,
  StatusBadge,
  Text,
} from '@/components/ui';
import { useDonationDraft } from '@/features/donor/donation';
import { useCampaign } from '@/features/donor/hooks';
import { useT } from '@/i18n';
import { formatPHPWhole, formatRelative } from '@/lib/format';

export default function CampaignDetail() {
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const campaign = useCampaign(id);

  const donate = () => {
    useDonationDraft.getState().begin(id);
    router.push('/donor/donate/type');
  };

  return (
    <Screen
      header={<AppHeader />}
      footer={
        campaign.data ? (
          <Button
            title={t('donor.donateNow')}
            variant="cta"
            leadingIcon="heart"
            onPress={donate}
            testID="donate-now"
          />
        ) : undefined
      }
      refreshing={campaign.isRefetching}
      onRefresh={() => campaign.refetch()}
      contentClassName="gap-4"
      testID="campaign-detail"
    >
      <QueryView
        query={campaign}
        loading={
          <View className="gap-4">
            <Skeleton height={200} radius={22} />
            <Skeleton width="80%" height={24} />
            <Skeleton height={140} radius={22} />
          </View>
        }
      >
        {(c) => (
          <>
            <View className="h-[200px] overflow-hidden rounded-card bg-muted">
              <CoverImage
                uri={c.coverImage}
                blurhash={c.coverBlurhash}
                accessibilityLabel={c.title}
              />
              <View className="absolute left-3 top-3">
                <StatusBadge status={c.status} />
              </View>
            </View>

            <View className="gap-2">
              <Text variant="title3" weight="bold" accessibilityRole="header">
                {c.title}
              </Text>
              <View className="flex-row items-center gap-2.5">
                <Avatar name={c.barangay} size={32} />
                <Text variant="footnote" className="flex-1">
                  <Text variant="footnote" weight="semibold">
                    {t('common.brgy', { name: c.barangay })}
                  </Text>
                  <Text variant="footnote" tone="secondary">
                    {' · '}
                    {t('donor.verifiedPartner')}
                  </Text>
                </Text>
              </View>
            </View>

            <Card className="gap-3">
              {c.goalAmount ? (
                <ProgressBar
                  size="md"
                  value={c.raisedAmount / c.goalAmount}
                  accessibilityLabel={`${formatPHPWhole(c.raisedAmount)} ${t('donor.raisedOf', { goal: formatPHPWhole(c.goalAmount) })}`}
                />
              ) : null}
              <View className="flex-row items-baseline justify-between">
                <Text variant="subhead" weight="bold" tone="primary">
                  {formatPHPWhole(c.raisedAmount)}
                </Text>
                <Text variant="footnote" tone="secondary">
                  {c.goalAmount
                    ? t('donor.raisedOf', { goal: formatPHPWhole(c.goalAmount) })
                    : t('donor.raisedSoFar')}
                </Text>
              </View>
              <View className="flex-row gap-2">
                <StatCard size="sm" value={String(c.donors)} label={t('donor.donors')} />
                <StatCard
                  size="sm"
                  value={String(c.householdsAffected)}
                  label={t('donor.households')}
                />
                {c.daysLeft != null ? (
                  <StatCard size="sm" value={String(c.daysLeft)} label={t('donor.daysLeft')} />
                ) : (
                  <StatCard
                    size="sm"
                    value={String(c.householdsServed)}
                    label={t('donor.served')}
                  />
                )}
              </View>
            </Card>

            <SectionHeader title={t('donor.stillNeeded')} />
            {c.needs.length ? (
              <View className="flex-row flex-wrap gap-2">
                {c.needs.map((n) => (
                  <View
                    key={n.item}
                    className="rounded-pill border border-border bg-card px-3.5 py-2"
                  >
                    <Text variant="footnote" weight="medium">
                      {`${n.item} ${n.qty}`}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <EmptyState compact icon="heart" tone="muted" title={t('donor.noNeedsYet')} />
            )}

            <SectionHeader title={t('donor.about')} />
            <Text variant="body" tone="secondary" selectable>
              {c.about}
            </Text>

            <SectionHeader title={t('donor.recentDonors')} />
            {c.recentDonors.length ? (
              c.recentDonors.map((d, i) => (
                <ListItem
                  key={`${d.name}-${i}`}
                  icon="heart"
                  iconTint="success"
                  title={d.name}
                  subtitle={`${d.summary} · ${formatRelative(d.at)}`}
                />
              ))
            ) : (
              <EmptyState compact icon="heart" tone="muted" title={t('donor.noDonorsYet')} />
            )}
          </>
        )}
      </QueryView>
    </Screen>
  );
}
