import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { AppHeader } from '@/components/domain';
import {
  Button,
  Card,
  KeyValue,
  QueryView,
  Screen,
  Skeleton,
  Text,
  dialog,
  toast,
} from '@/components/ui';
import { DonationCard } from '@/features/donor/DonationCard';
import { unitLabel } from '@/features/donor/give';
import { useCancelDonation, useDonation } from '@/features/donor/hooks';
import { PaymentOverlays } from '@/features/donor/PaymentOverlays';
import { usePayment } from '@/features/donor/usePayment';
import { paymentLabel } from '@/features/shared/labels';
import { useT } from '@/i18n';
import { formatDateTime, formatDayDate, formatPHP } from '@/lib/format';
import { ApiError } from '@/services/api';
import { colors } from '@/theme/tokens';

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

  return (
    <Screen
      header={
        <AppHeader
          title={donation.data ? t('donor.donationNo', { code: donation.data.code }) : ''}
        />
      }
      refreshing={donation.isRefetching}
      onRefresh={() => donation.refetch()}
      testID="donation-detail"
    >
      <QueryView query={donation} loading={<Skeleton height={380} radius={22} />}>
        {(d) => (
          <>
            <DonationCard d={d} onPay={() => payment.resume(d)} />
            <Card className="gap-2">
              <KeyValue label={t('donor.reference')} value={d.code} />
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
              <View className="items-center gap-2 pt-2">
                <View
                  className="rounded-field border border-border bg-white p-2"
                  accessible
                  accessibilityRole="image"
                  accessibilityLabel={t('donor.qrLabel', { code: d.code })}
                >
                  <QRCode
                    value={`reliefnet:donation:${d.id}`}
                    size={128}
                    color={colors.text}
                    backgroundColor="#FFFFFF"
                  />
                </View>
                <Text variant="label" tone="secondary">
                  {t('donor.qrHint')}
                </Text>
              </View>
            ) : null}
            {d.status === 'Pledged' ? (
              <Text variant="label" tone="secondary">
                {t('give.pledgeNotDelivered')}
              </Text>
            ) : null}
            {d.canCancel ? (
              <Button
                title={t('give.cancelPledge')}
                variant="ghost"
                leadingIcon="xCircle"
                loading={cancel.isPending}
                onPress={() =>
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
                  })
                }
                testID="donation-cancel"
              />
            ) : null}
          </>
        )}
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
