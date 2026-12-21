import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { AppHeader, StatusTimeline } from '@/components/domain';
import {
  Button,
  Card,
  Icon,
  KeyValue,
  ProgressBar,
  QueryView,
  Screen,
  Skeleton,
  StatusBadge,
  Text,
  dialog,
  toBadgeStatus,
  toast,
  type BadgeStatus,
  type IconName,
} from '@/components/ui';
import { distributionProgress, donationSummary } from '@/features/donor/DonationCard';
import { unitLabel } from '@/features/donor/give';
import { useCancelDonation, useDonation } from '@/features/donor/hooks';
import { PaymentOverlays } from '@/features/donor/PaymentOverlays';
import { usePayment } from '@/features/donor/usePayment';
import { donationBadge, donationTimeline, paymentLabel } from '@/features/shared/labels';
import { useT } from '@/i18n';
import { formatDateTime, formatDayDate, formatPHP } from '@/lib/format';
import { ApiError } from '@/services/api';
import { colors, type ColorToken } from '@/theme/tokens';
import type { Donation } from '@/types/domain';

/** Icon tile tint per status family, matching the badge. */
const tile: Record<BadgeStatus, { bg: string; ink: ColorToken }> = {
  Pending: { bg: 'bg-neutral-light', ink: 'neutral-ink' },
  Verified: { bg: 'bg-primary-light', ink: 'primary' },
  Ongoing: { bg: 'bg-warning-light', ink: 'warning-ink' },
  Waiting: { bg: 'bg-warning-light', ink: 'warning-ink' },
  Priority: { bg: 'bg-priority-light', ink: 'priority-ink' },
  Completed: { bg: 'bg-success-light', ink: 'success-ink' },
  Rejected: { bg: 'bg-danger-light', ink: 'danger-ink' },
  Urgent: { bg: 'bg-danger-light', ink: 'danger-ink' },
};

export default function DonationDetail() {
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const donation = useDonation(id);
  const cancel = useCancelDonation(id);
  const payment = usePayment();

  const { phase } = payment.state;
  const { reset } = payment;
  const { refetch } = donation;
  useEffect(() => {
    if (phase === 'done') {
      toast.success(t('donor.paymentReceived'));
      refetch();
      reset();
    }
  }, [phase, reset, refetch, t]);

  const d = donation.data;
  const awaitingPayment =
    d &&
    d.status !== 'Cancelled' &&
    (d.paymentStatus === 'pending' || d.paymentStatus === 'failed');

  const confirmCancel = () =>
    dialog.confirm({
      title: t('give.cancelTitle'),
      message: t('give.cancelBody'),
      primary: {
        label: t('give.cancelConfirm'),
        destructive: true,
        onPress: () =>
          cancel
            .mutateAsync(undefined)
            .then(() => toast.success(t('give.cancelled')))
            .catch((e) =>
              dialog.error(
                t('common.errorTitle'),
                e instanceof ApiError ? e.message : t('common.errorBody'),
              ),
            ),
      },
      secondary: { label: t('common.back') },
    });

  const footer =
    d && (d.canCancel || awaitingPayment || d.beneficiaries.length) ? (
      <>
        {d.canCancel ? (
          <Button
            title={t('give.cancelPledge')}
            variant="ghost"
            loading={cancel.isPending}
            onPress={confirmCancel}
            className="flex-1"
            testID="donation-cancel"
          />
        ) : null}
        {awaitingPayment ? (
          <Button
            title={t('donor.payNow')}
            variant="cta"
            leadingIcon="wallet"
            onPress={() => payment.resume(d)}
            className="flex-[1.6]"
            testID="donation-pay"
          />
        ) : d.beneficiaries.length ? (
          <Button
            title={t('donor.viewBeneficiaries', {
              count: d.beneficiaries.filter((b) => b.deliveredAt).length,
            })}
            variant="primary"
            onPress={() => router.push(`/donor/donations/${d.id}/beneficiaries`)}
            className="flex-[1.6]"
          />
        ) : null}
      </>
    ) : undefined;

  return (
    <Screen
      header={<AppHeader title={d ? t('donor.donationNo', { code: d.code }) : ''} />}
      footer={footer}
      refreshing={donation.isRefetching}
      onRefresh={() => donation.refetch()}
      contentClassName="gap-3.5"
      testID="donation-detail"
    >
      <QueryView
        query={donation}
        loading={
          <>
            <Skeleton height={110} radius={12} />
            <Skeleton height={260} radius={12} />
          </>
        }
      >
        {(d) => <DonationBody d={d} />}
      </QueryView>
      <PaymentOverlays
        payment={payment}
        onClose={() => {
          payment.reset();
          refetch();
        }}
      />
    </Screen>
  );
}

function DonationBody({ d }: { d: Donation }) {
  const { t } = useT();
  const badge = donationBadge(d);
  const family = tile[toBadgeStatus(badge.status)];
  const icon: IconName = d.cashAmount && !d.items.length ? 'wallet' : 'food';
  const kind =
    d.items.length && d.cashAmount
      ? `${t('donor.goods')} + ${paymentLabel(d.paymentMethod)}`
      : d.items.length
        ? t('donor.goods')
        : paymentLabel(d.paymentMethod);

  return (
    <>
      <Card testID={`donation-card-${d.code}`} className="flex-row items-start gap-3.5">
        <View className={`h-[52px] w-[52px] items-center justify-center rounded-card ${family.bg}`}>
          <Icon name={icon} size={26} color={family.ink} />
        </View>
        <View className="flex-1 gap-2">
          <Text variant="subhead" weight="bold">
            {donationSummary(d)}
          </Text>
          <Text variant="footnote" tone="secondary">
            {`${kind} · ${t('donor.reference')} ${d.code}`}
          </Text>
          <StatusBadge status={badge.status} label={badge.label} />
        </View>
      </Card>

      <Card className="gap-3.5">
        <Text variant="body" weight="bold" accessibilityRole="header">
          {t('donor.progress')}
        </Text>
        {d.packsTotal > 0 && d.status !== 'Pledged' ? (
          <View className="gap-1.5">
            <View className="flex-row justify-between">
              <Text variant="footnote" tone="secondary">
                {t('donor.packsDistributed', { done: d.packsDistributed, total: d.packsTotal })}
              </Text>
              <Text variant="footnote" weight="bold">
                {`${Math.round(distributionProgress(d) * 100)}%`}
              </Text>
            </View>
            <ProgressBar
              value={distributionProgress(d)}
              size="md"
              accessibilityLabel={t('donor.packsDistributed', {
                done: d.packsDistributed,
                total: d.packsTotal,
              })}
              testID={`donation-progress-${d.code}`}
            />
          </View>
        ) : null}
        <StatusTimeline
          size="md"
          steps={donationTimeline(d)}
          testID={`donation-timeline-${d.code}`}
        />
      </Card>

      <Card className="gap-2.5">
        <Text variant="body" weight="bold" accessibilityRole="header">
          {t('common.details')}
        </Text>
        <KeyValue label={t('donor.beneficiaryArea')} value={d.campaignTitle} />
        {d.barangayName ? (
          <KeyValue label={t('give.summaryBarangay')} value={d.barangayName} />
        ) : null}
        {d.purokName ? <KeyValue label={t('give.summaryPurok')} value={d.purokName} /> : null}
        {d.requestCode ? (
          <KeyValue
            label={t('give.summaryCovers')}
            value={`#${d.requestCode} · ${d.requestQuantity ?? 0} ${unitLabel(d.requestUnit)}`}
          />
        ) : null}
        {d.cancelledAt ? (
          <KeyValue
            label={t('give.cancelled')}
            value={[formatDateTime(d.cancelledAt), d.cancellationReason]
              .filter(Boolean)
              .join(' · ')}
            tone="danger"
          />
        ) : null}
        <KeyValue label={t('resident.submitted')} value={formatDateTime(d.createdAt)} />
        {d.cashAmount ? (
          <KeyValue
            label={t('donor.cashVia', { method: paymentLabel(d.paymentMethod) })}
            value={
              d.paymentStatus === 'refunded'
                ? `${formatPHP(d.cashAmount)} · ${t('donor.refunded')}`
                : formatPHP(d.cashAmount)
            }
            tone={
              d.paymentStatus === 'paid'
                ? 'success'
                : d.paymentStatus === 'refunded'
                  ? 'danger'
                  : 'secondary'
            }
          />
        ) : null}
        {d.scheduledAt ? (
          <KeyValue label={t('donor.delivery')} value={formatDayDate(d.scheduledAt)} />
        ) : null}
      </Card>

      {d.items.length && d.status === 'Pledged' ? (
        <Card className="items-center gap-2">
          <View
            className="rounded-input border border-border bg-white p-2"
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('donor.qrLabel', { code: d.code })}
          >
            <QRCode
              value={`reliefnet:donation:${d.id}`}
              size={140}
              color={colors.text}
              backgroundColor="#FFFFFF"
            />
          </View>
          <Text variant="footnote" tone="secondary" className="text-center">
            {t('donor.qrHint')}
          </Text>
          <Text variant="label" tone="secondary" className="text-center">
            {t('give.pledgeNotDelivered')}
          </Text>
        </Card>
      ) : d.status === 'Pledged' ? (
        <Text variant="label" tone="secondary">
          {t('give.pledgeNotDelivered')}
        </Text>
      ) : null}
    </>
  );
}
