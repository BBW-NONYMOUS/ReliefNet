import { router } from 'expo-router';
import { View } from 'react-native';

import { CoverImage, StatusTimeline } from '@/components/domain';
import { Button, MediaCard, ProgressBar, StatusBadge, Text } from '@/components/ui';
import { donationBadge, donationTimeline, paymentLabel } from '@/features/shared/labels';
import { t } from '@/i18n';
import { formatPHP } from '@/lib/format';
import type { Donation } from '@/types/domain';

/** "5 relief packs · Brgy. San Isidro · Flash flood" style one-liner. */
export function donationSummary(d: Donation): string {
  const goods = d.items.length
    ? d.items
        .map(
          (i) =>
            `${i.sku === 'other' ? i.label : t(`donor.items.${i.sku}` as 'donor.items.rice')} ${i.qty}`,
        )
        .join(', ')
    : null;
  const cash = d.cashAmount ? `${formatPHP(d.cashAmount)} ${paymentLabel(d.paymentMethod)}` : null;
  return [
    goods && cash
      ? t('donor.goodsAndCash', { amount: formatPHP(d.cashAmount ?? 0) })
      : (goods ?? cash),
    d.campaignTitle,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Distribution progress is derived from the same numbers the beneficiary list shows. */
export function distributionProgress(d: Pick<Donation, 'packsDistributed' | 'packsTotal'>) {
  return d.packsTotal > 0 ? d.packsDistributed / d.packsTotal : 0;
}

export function DonationCard({ d, onPay }: { d: Donation; onPay?: () => void }) {
  const badge = donationBadge(d);
  // A cancelled pledge keeps its last payment state but must never offer payment again.
  const awaitingPayment =
    d.status !== 'Cancelled' && (d.paymentStatus === 'pending' || d.paymentStatus === 'failed');
  const delivered = d.beneficiaries.filter((b) => b.deliveredAt).length;
  return (
    <MediaCard
      media={<CoverImage uri="illustration:relief" />}
      mediaHeight={90}
      onPress={() => router.push(`/donor/donations/${d.id}`)}
      testID={`donation-card-${d.code}`}
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text variant="callout" weight="semibold" className="flex-1">
          {t('donor.donationNo', { code: d.code })}
        </Text>
        <StatusBadge status={badge.status} label={badge.label} />
      </View>
      <Text variant="footnote" tone="secondary">
        {donationSummary(d)}
      </Text>
      {d.packsTotal > 0 && d.status !== 'Pledged' ? (
        <View className="gap-1.5">
          <ProgressBar
            value={distributionProgress(d)}
            accessibilityLabel={t('donor.packsDistributed', {
              done: d.packsDistributed,
              total: d.packsTotal,
            })}
            testID={`donation-progress-${d.code}`}
          />
          <View className="flex-row justify-between">
            <Text variant="label" weight="medium" tone="primary">
              {t('donor.packsDistributed', { done: d.packsDistributed, total: d.packsTotal })}
            </Text>
            <Text variant="label" tone="secondary">
              {`${Math.round(distributionProgress(d) * 100)}%`}
            </Text>
          </View>
        </View>
      ) : null}
      <StatusTimeline steps={donationTimeline(d)} testID={`donation-timeline-${d.code}`} />
      {awaitingPayment && onPay ? (
        <Button title={t('donor.payNow')} leadingIcon="wallet" size="sm" onPress={onPay} />
      ) : d.beneficiaries.length ? (
        <Button
          title={t('donor.viewBeneficiaries', { count: delivered })}
          variant="secondary"
          size="sm"
          onPress={() => router.push(`/donor/donations/${d.id}/beneficiaries`)}
        />
      ) : null}
    </MediaCard>
  );
}
