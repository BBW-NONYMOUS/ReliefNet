import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { AppHeader } from '@/components/domain';
import { VStack } from '@/components/gluestack/vstack';
import { ReliefArtwork } from '@/components/illustrations/ReliefArtwork';
import {
  ListItem,
  QueryView,
  Screen,
  SegmentedControl,
  Skeleton,
  SkeletonRow,
  toast,
} from '@/components/ui';
import { DonationCard, donationSummary } from '@/features/donor/DonationCard';
import { useMyDonations } from '@/features/donor/hooks';
import { PaymentOverlays } from '@/features/donor/PaymentOverlays';
import { usePayment } from '@/features/donor/usePayment';
import { OutboxNotice } from '@/features/resident/components';
import { useT } from '@/i18n';
import { formatShortDate } from '@/lib/format';

type Tab = 'active' | 'completed';

export default function Tracking() {
  const { t } = useT();
  const [tab, setTab] = useState<Tab>('active');
  const donations = useMyDonations();
  const payment = usePayment();

  const { phase } = payment.state;
  const { reset } = payment;
  const { refetch } = donations;
  useEffect(() => {
    if (phase === 'done') {
      toast.success(t('donor.paymentReceived'));
      refetch();
      reset();
    }
  }, [phase, reset, refetch, t]);

  // Cancelled pledges are closed records: they leave Active and list with the finished ones.
  const closed = (d: { status: string }) => d.status === 'Completed' || d.status === 'Cancelled';
  const active = donations.data?.filter((d) => !closed(d)) ?? [];
  const completed = donations.data?.filter(closed) ?? [];

  return (
    <Screen
      header={<AppHeader title={t('donor.myDonations')} onBack={null} />}
      refreshing={donations.isRefetching}
      onRefresh={() => donations.refetch()}
      tabBarInset
      contentClassName="gap-3"
      testID="tracking-screen"
    >
      <OutboxNotice />
      <SegmentedControl<Tab>
        value={tab}
        onChange={setTab}
        segments={[
          { value: 'active', label: t('donor.active'), count: active.length },
          { value: 'completed', label: t('donor.completed') },
        ]}
        testID="tracking-tabs"
      />
      <QueryView
        query={donations}
        loading={
          <VStack space="md">
            <Skeleton height={340} radius={12} />
            <SkeletonRow />
          </VStack>
        }
        isEmpty={() => (tab === 'active' ? active.length === 0 : completed.length === 0)}
        empty={
          tab === 'active'
            ? {
                icon: 'truck',
                illustration: <ReliefArtwork kind="delivery" width={150} />,
                title: t('donor.noActive'),
                body: t('donor.noActiveBody'),
                action: {
                  label: t('donor.startDonating'),
                  icon: 'search',
                  onPress: () => router.navigate('/donor'),
                },
              }
            : {
                illustration: <ReliefArtwork kind="gift" width={150} />,
                tone: 'success',
                title: t('donor.noCompleted'),
                body: t('donor.noCompletedBody'),
              }
        }
      >
        {() =>
          tab === 'active'
            ? active.map((d) => <DonationCard key={d.id} d={d} onPay={() => payment.resume(d)} />)
            : completed.map((d) => (
                <ListItem
                  key={d.id}
                  icon={d.status === 'Cancelled' ? 'xCircle' : 'heart'}
                  iconTint={d.status === 'Cancelled' ? 'muted' : 'success'}
                  title={t('donor.donationNo', { code: d.code })}
                  subtitle={
                    d.status === 'Cancelled'
                      ? `${donationSummary(d)} · ${formatShortDate(d.cancelledAt ?? d.createdAt)}`
                      : `${donationSummary(d)} · ${t('donor.packsDistributed', { done: d.packsDistributed, total: d.packsTotal })} · ${formatShortDate(d.createdAt)}`
                  }
                  status={d.status === 'Cancelled' ? 'Cancelled' : 'Completed'}
                  onPress={() => router.push(`/donor/donations/${d.id}`)}
                />
              ))
        }
      </QueryView>
      <PaymentOverlays
        payment={payment}
        onClose={() => {
          reset();
          refetch();
        }}
      />
    </Screen>
  );
}
