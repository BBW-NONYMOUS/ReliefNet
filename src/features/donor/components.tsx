import { router } from 'expo-router';

import { CampaignCard } from '@/components/domain';
import { ListItem } from '@/components/ui';
import { categoryIcon, categoryShort, membersLabel } from '@/features/shared/labels';
import { t } from '@/i18n';
import { formatPHPWhole } from '@/lib/format';
import type { Campaign, OpenRequest } from '@/types/domain';

export function DonorCampaignCard({
  c,
  layout = 'horizontal',
}: {
  c: Campaign;
  layout?: 'horizontal' | 'vertical';
}) {
  return (
    <CampaignCard
      testID={`campaign-${c.id}`}
      layout={layout}
      title={c.title}
      subtitle={c.subtitle}
      coverImage={c.coverImage}
      coverBlurhash={c.coverBlurhash}
      status={c.status}
      // Without a stored goal the bar tracks households served instead of pesos.
      progress={
        c.goalAmount
          ? c.raisedAmount / c.goalAmount
          : c.householdsAffected
            ? c.householdsServed / c.householdsAffected
            : 0
      }
      progressLabel={
        c.goalAmount
          ? `${formatPHPWhole(c.raisedAmount)} / ${formatPHPWhole(c.goalAmount)}`
          : t('donor.servedOf', { served: c.householdsServed, total: c.householdsAffected })
      }
      metaLeft={t('donor.raised', { amount: formatPHPWhole(c.raisedAmount) })}
      metaRight={
        c.goalAmount
          ? t('donor.ofGoal', { goal: formatPHPWhole(c.goalAmount), donors: c.donors })
          : t('donor.donorsCount', { donors: c.donors })
      }
      onPress={() => router.push(`/donor/campaigns/${c.id}`)}
    />
  );
}

/** Donor-safe request row: household code and purok only — never a name or address. */
export function OpenRequestItem({ r }: { r: OpenRequest }) {
  const vulnerable =
    r.vulnerableNote ??
    (r.vulnerableMembers
      ? t('donor.vulnerableCount', { count: r.vulnerableMembers }).replace(/ · $/, '')
      : null);
  return (
    <ListItem
      icon={categoryIcon[r.category]}
      iconTint={r.urgency === 'normal' ? 'primary' : 'danger'}
      title={`#${r.code} · ${categoryShort(r.category)}`}
      subtitle={[membersLabel(r.householdMembers), vulnerable, r.purokName]
        .filter(Boolean)
        .join(' · ')}
      status={r.urgency === 'normal' ? r.status : 'Urgent'}
      onPress={() =>
        r.campaignId
          ? router.push(`/donor/campaigns/${r.campaignId}`)
          : router.push('/donor/open-requests')
      }
    />
  );
}
