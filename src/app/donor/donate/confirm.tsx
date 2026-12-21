import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { ReliefArtwork } from '@/components/illustrations/ReliefArtwork';
import {
  Button,
  Card,
  KeyValue,
  QueryView,
  Screen,
  Skeleton,
  statusLabel,
  Text,
} from '@/components/ui';
import { useUser } from '@/features/auth/store';
import { useDonationDraft } from '@/features/donor/donation';
import { useDonation } from '@/features/donor/hooks';
import { firstName, paymentLabel } from '@/features/shared/labels';
import { useT } from '@/i18n';
import { formatDateTime, formatDayDate, formatPHP } from '@/lib/format';
import { colors } from '@/theme/tokens';

function SuccessCheck() {
  const reduce = useReducedMotion();
  const scale = useSharedValue(reduce ? 1 : 0.3);
  const opacity = useSharedValue(reduce ? 1 : 0);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (reduce) return;
    opacity.value = withSpring(1);
    scale.value = withDelay(80, withSpring(1, { damping: 11, stiffness: 160 }));
  }, [reduce, opacity, scale]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={style}>
      <ReliefArtwork kind="success" width={160} />
    </Animated.View>
  );
}

export default function DonateConfirm() {
  const { t } = useT();
  const user = useUser();
  const { donationId } = useLocalSearchParams<{ donationId: string }>();
  const donation = useDonation(donationId);
  const reset = useDonationDraft((s) => s.reset);

  // The flow is finished: clear the draft so the next donation starts clean.
  useEffect(() => {
    reset();
  }, [reset]);

  return (
    <Screen contentClassName="items-center gap-5 px-6 pt-8" testID="donate-confirm">
      <SuccessCheck />
      <Text variant="title2" weight="bold" className="text-center" accessibilityRole="header">
        {t('donor.thanks', { name: firstName(user?.fullName) })}
      </Text>
      <QueryView query={donation} loading={<Skeleton height={200} radius={22} />}>
        {(d) => {
          const goods = d.items
            .map(
              (i) =>
                `${i.sku === 'other' ? i.label : t(`donor.items.${i.sku}` as 'donor.items.rice')} ${i.qty}`,
            )
            .join(' · ');
          return (
            <>
              <Text variant="body" tone="secondary" className="max-w-80 text-center">
                {d.items.length
                  ? t('donor.recorded', { code: d.code })
                  : t('donor.recordedCash', { code: d.code })}
              </Text>
              <Card className="w-full gap-2">
                <KeyValue label={t('donor.reference')} value={d.code} />
                {d.receiptNumber ? (
                  <KeyValue
                    label={t('donor.receiptNumber')}
                    value={d.receiptNumber}
                    tone="success"
                  />
                ) : null}
                {d.receiptNumber && d.paidAt ? (
                  <KeyValue label={t('donor.paidOn')} value={formatDateTime(d.paidAt)} />
                ) : null}
                <KeyValue label={t('donor.beneficiaryArea')} value={d.campaignTitle} />
                {goods ? <KeyValue label={t('donor.goods')} value={goods} /> : null}
                {d.cashAmount ? (
                  <KeyValue
                    label={t('donor.cashVia', { method: paymentLabel(d.paymentMethod) })}
                    value={formatPHP(d.cashAmount)}
                    tone="success"
                  />
                ) : null}
                {d.scheduledAt ? (
                  <KeyValue
                    label={t('donor.delivery')}
                    value={`${formatDayDate(d.scheduledAt)} · ${
                      d.scheduleConfirmedAt
                        ? t('donor.scheduleConfirmed')
                        : t('donor.scheduleAwaiting')
                    }`}
                  />
                ) : null}
                <KeyValue
                  label={t('donor.statusLabel')}
                  value={statusLabel(d.status)}
                  tone="primary"
                />
              </Card>
              {d.items.length ? (
                <View className="items-center gap-2">
                  <View
                    className="rounded-field border border-border bg-white p-2"
                    accessible
                    accessibilityRole="image"
                    accessibilityLabel={t('donor.qrLabel', { code: d.code })}
                  >
                    <QRCode
                      value={`reliefnet:donation:${d.id}`}
                      size={120}
                      color={colors.text}
                      backgroundColor="#FFFFFF"
                    />
                  </View>
                  <Text variant="label" tone="secondary" className="text-center">
                    {t('donor.qrHint')}
                  </Text>
                </View>
              ) : null}
            </>
          );
        }}
      </QueryView>
      <View className="w-full gap-2.5 pt-2">
        <Button
          title={t('donor.trackMine')}
          onPress={() => {
            router.dismissTo(`/donor/donations/${donationId}`);
          }}
          testID="confirm-track"
        />
        <Button
          title={t('donor.backHome')}
          variant="ghost"
          onPress={() => router.dismissTo('/donor')}
        />
      </View>
    </Screen>
  );
}
