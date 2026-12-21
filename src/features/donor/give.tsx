import { View } from 'react-native';

import { Button, Card, Icon, PressableScale, StatusBadge, Text } from '@/components/ui';
import { categoryIcon, categoryShort, urgencyLabel } from '@/features/shared/labels';
import { t } from '@/i18n';
import { formatShortDate } from '@/lib/format';

import type {
  AreaStatus,
  DonorBarangay,
  DonorPurok,
  Need,
  NeedTotals,
  NeedUnit,
  Urgency,
} from '@/types/domain';

export const unitLabel = (unit: NeedUnit | null | undefined) =>
  unit === 'person' ? t('give.unitPerson') : t('give.unitUnit');

/** Badge for a barangay or purok: urgent needs read Urgent, otherwise the area's state. */
export function areaBadge(
  status: AreaStatus,
  urgency: Urgency | null,
): { status: string; label: string } {
  if (status === 'needs_help') {
    return urgency && urgency !== 'normal'
      ? { status: 'Urgent', label: urgencyLabel(urgency) }
      : { status: 'Pending', label: t('give.statusNeedsHelp') };
  }
  if (status === 'fully_pledged')
    return { status: 'Verified', label: t('give.statusFullyPledged') };
  return { status: 'Waiting', label: t('give.statusNoNeeds') };
}

const purokCount = (count: number) =>
  count === 1 ? t('give.purokOne') : t('give.puroks', { count });
const openNeedCount = (count: number) =>
  count === 1 ? t('give.openNeedOne') : t('give.openNeeds', { count });

export function BarangayCard({ b, onPress }: { b: DonorBarangay; onPress: () => void }) {
  const badge = areaBadge(b.status, b.topUrgency);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${b.name}, ${badge.label}, ${openNeedCount(b.openNeeds)}`}
      testID={`give-barangay-${b.id}`}
    >
      <Card className="gap-2">
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1 gap-0.5">
            <Text variant="callout" weight="semibold">
              {t('common.brgy', { name: b.name })}
            </Text>
            {b.address || b.municipality ? (
              <Text variant="footnote" tone="secondary" numberOfLines={1}>
                {[b.address, b.municipality].filter(Boolean).join(', ')}
              </Text>
            ) : null}
          </View>
          <StatusBadge status={badge.status} label={badge.label} />
        </View>
        <Text variant="footnote" tone="secondary">
          {[purokCount(b.purokCount), openNeedCount(b.openNeeds)].join(' · ')}
        </Text>
        {b.categories.length ? <CategoryIcons categories={b.categories} /> : null}
      </Card>
    </PressableScale>
  );
}

function CategoryIcons({ categories }: { categories: DonorBarangay['categories'] }) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {categories.map((c) => (
        <View
          key={c}
          className="flex-row items-center gap-1 rounded-full bg-primary-light px-2.5 py-1"
        >
          <Icon name={categoryIcon[c]} size={14} color="primary" />
          <Text variant="label" tone="primary">
            {categoryShort(c)}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function PurokCard({ p, onPress }: { p: DonorPurok; onPress: () => void }) {
  const badge = areaBadge(p.status, p.topUrgency);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${p.name}, ${badge.label}`}
      testID={`give-purok-${p.id}`}
    >
      <Card className="gap-2">
        <View className="flex-row items-center justify-between gap-2">
          <Text variant="callout" weight="semibold" className="flex-1">
            {p.name}
          </Text>
          <StatusBadge status={badge.status} label={badge.label} />
        </View>
        {p.needs.length ? (
          p.needs.map((n) => (
            <View key={`${n.category}-${n.unit}`} className="gap-1">
              <View className="flex-row items-center gap-2">
                <Icon name={categoryIcon[n.category]} size={16} color="primary" />
                <Text variant="footnote" weight="medium" className="flex-1">
                  {categoryShort(n.category)}
                </Text>
                <Text variant="label" tone="secondary">
                  {`${n.remaining} / ${n.requested} ${unitLabel(n.unit)} · ${t('give.remaining').toLowerCase()}`}
                </Text>
              </View>
              <TotalsBar totals={n} unit={n.unit} />
            </View>
          ))
        ) : (
          <Text variant="footnote" tone="secondary">
            {t('give.purokNoNeeds')}
          </Text>
        )}
      </Card>
    </PressableScale>
  );
}

/** Received (solid) then pledged (lighter): a pledge is never shown as delivered. */
export function TotalsBar({ totals, unit }: { totals: NeedTotals; unit: NeedUnit | null }) {
  const label = t('give.progressLabel', {
    received: totals.received,
    pledged: totals.pledged,
    requested: totals.requested,
    unit: unitLabel(unit),
  });
  const share = (n: number) => (totals.requested > 0 ? Math.min(1, n / totals.requested) : 0);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} className="gap-1">
      <View className="h-2 flex-row overflow-hidden rounded-full bg-muted">
        <View className="bg-success" style={{ width: `${share(totals.received) * 100}%` }} />
        <View className="bg-primary/40" style={{ width: `${share(totals.pledged) * 100}%` }} />
      </View>
    </View>
  );
}

export function NeedCard({ n, onSupport }: { n: Need; onSupport: () => void }) {
  return (
    <Card className="gap-2.5" testID={`give-need-${n.code}`}>
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row items-center gap-2">
          <Icon name={categoryIcon[n.category]} size={18} color="primary" />
          <Text variant="callout" weight="semibold" className="flex-1">
            {`#${n.code} · ${categoryShort(n.category)}`}
          </Text>
        </View>
        <StatusBadge
          status={n.urgency === 'normal' ? 'Verified' : 'Urgent'}
          label={n.urgency === 'normal' ? t('status.Verified') : urgencyLabel(n.urgency)}
        />
      </View>
      <Text variant="footnote">{n.description}</Text>
      <View className="flex-row flex-wrap gap-x-4 gap-y-1">
        <Stat label={t('give.requested')} value={n.quantity} />
        <Stat label={t('give.received')} value={n.receivedQuantity} />
        <Stat label={t('give.pledged')} value={n.pledgedQuantity} />
        <Stat label={t('give.remaining')} value={n.remainingQuantity} strong />
      </View>
      <TotalsBar
        totals={{
          requested: n.quantity,
          pledged: n.pledgedQuantity,
          received: n.receivedQuantity,
          remaining: n.remainingQuantity,
        }}
        unit={n.unit}
      />
      <Text variant="label" tone="secondary">
        {[
          n.householdCode,
          unitLabel(n.unit),
          n.verifiedAt ? t('give.verifiedOn', { date: formatShortDate(n.verifiedAt) }) : null,
        ]
          .filter(Boolean)
          .join(' · ')}
      </Text>
      <Button
        title={n.eligible ? t('give.support') : t('give.fullyPledged')}
        size="sm"
        disabled={!n.eligible}
        leadingIcon={n.eligible ? 'handHeart' : 'checkCircle'}
        onPress={onSupport}
        testID={`give-support-${n.code}`}
      />
    </Card>
  );
}

function Stat({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <Text
      variant="label"
      tone={strong ? 'primary' : 'secondary'}
      weight={strong ? 'semibold' : undefined}
    >
      {`${label}: ${value}`}
    </Text>
  );
}

export function ProgressNote() {
  return (
    <View className="flex-row gap-2">
      <Icon name="shield" size={16} color="text-secondary" />
      <Text variant="label" tone="secondary" className="flex-1">
        {t('give.privacy')}
      </Text>
    </View>
  );
}
