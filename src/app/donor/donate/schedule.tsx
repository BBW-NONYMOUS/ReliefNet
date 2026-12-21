import { Redirect, router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { AppHeader } from '@/components/domain';
import {
  Button,
  Card,
  Chip,
  ChipGroup,
  EmptyState,
  FieldLabel,
  Icon,
  KeyValue,
  OptionCard,
  Screen,
  Skeleton,
  Stepper,
  Text,
  TextField,
  type IconName,
} from '@/components/ui';
import { dialog } from '@/components/ui/dialogStore';
import { useUser } from '@/features/auth/store';
import {
  CASH_PRESETS,
  cashAmountOf,
  itemsOf,
  toPayload,
  useDonationDraft,
  validateStep2,
  type DonationErrors,
} from '@/features/donor/donation';
import { unitLabel } from '@/features/donor/give';
import { useSlots } from '@/features/donor/hooks';
import { PaymentOverlays } from '@/features/donor/PaymentOverlays';
import { usePayment } from '@/features/donor/usePayment';
import { useT } from '@/i18n';
import { cn } from '@/lib/cn';
import { formatDayDate, formatPHP } from '@/lib/format';
import { paymentReturnUrl } from '@/services/payments';

import type { PaymentMethod } from '@/types/domain';

const PAYMENT_METHODS: { value: PaymentMethod; icon: IconName }[] = [
  { value: 'gcash', icon: 'phoneApp' },
  { value: 'maya', icon: 'wallet' },
  { value: 'bank_qrph', icon: 'qr' },
];

export default function DonateSchedule() {
  const { t } = useT();
  const user = useUser();
  const { draft, update } = useDonationDraft();
  const target = draft.target;
  const slots = useSlots(Boolean(draft.campaignId || target));
  const payment = usePayment();
  const [errors, setErrors] = useState<DonationErrors>({});
  const [clientRef] = useState(() => draft.clientRef ?? `don_${user?.id}_${Date.now()}`);

  useEffect(() => {
    if (!draft.clientRef) update({ clientRef });
  }, [clientRef, draft.clientRef, update]);

  const items = itemsOf(draft);
  const hasGoods = items.length > 0;
  const cash = draft.mode === 'cash' ? cashAmountOf(draft) : 0;

  // Default the date strip to the first day with an open slot.
  useEffect(() => {
    if (!hasGoods || draft.date || !slots.data) return;
    const first = slots.data.find((d) => d.times.some((x) => x.available));
    if (first) update({ date: first.date });
  }, [hasGoods, draft.date, slots.data, update]);

  const day = useMemo(
    () => slots.data?.find((d) => d.date === draft.date),
    [slots.data, draft.date],
  );

  // Navigate once payment (or a goods pledge) is confirmed.
  const { state } = payment;
  useEffect(() => {
    if (state.phase === 'queued') {
      useDonationDraft.getState().reset();
      dialog.reminder(t('resident.waitingToSend'), t('offline.goodsSaved'));
      router.replace('/donor/tracking');
    }
    if (state.phase === 'done') {
      router.replace({
        pathname: '/donor/donate/confirm',
        params: { donationId: state.donation.id },
      });
    }
  }, [state, t]);

  // After a queued pledge the effect above resets the draft and replaces to Tracking;
  // redirecting here too would queue a second replace that can land on an empty form.
  if (!draft.campaignId && !target && state.phase !== 'queued') {
    return <Redirect href="/donor/donate/type" />;
  }

  const methodLabel = (m: PaymentMethod) =>
    m === 'gcash' ? t('donor.gcash') : m === 'maya' ? t('donor.maya') : t('donor.bank');
  const methodHint = (m: PaymentMethod) =>
    m === 'gcash' ? t('donor.gcashHint') : m === 'maya' ? t('donor.mayaHint') : t('donor.bankHint');

  const submit = () => {
    const e = validateStep2(draft);
    setErrors(e);
    if (Object.keys(e).length) return;
    const send = () => payment.submit(toPayload(draft, clientRef, paymentReturnUrl()));
    if (!target) return send();
    // Step 5 of the donor flow: confirm exactly where the pledge goes before saving it.
    dialog.confirm({
      title: t('give.confirmTitle'),
      message: t('give.confirmBody', {
        barangay: target.barangayName,
        purok: target.purokName ? ` · ${target.purokName}` : '',
        need:
          target.kind === 'need'
            ? `#${target.requestCode} · ${draft.requestQuantity} ${unitLabel(target.unit)}`
            : cash > 0
              ? formatPHP(cash)
              : goodsSummary,
      }),
      primary: { label: t('give.confirmSend'), icon: 'handHeart', onPress: send },
      secondary: { label: t('common.back') },
    });
  };

  const goodsSummary = items
    .map(
      (i) =>
        `${i.sku === 'other' ? i.label : t(`donor.items.${i.sku}` as 'donor.items.rice')} ${i.qty}`,
    )
    .join(' · ');
  const busy = state.phase === 'creating' || state.phase === 'paying';

  return (
    <Screen
      header={<AppHeader title={t('donor.donateTitle')} />}
      footer={
        <>
          <Button
            title={t('common.back')}
            variant="ghost"
            block={false}
            className="px-6"
            onPress={() => router.back()}
          />
          <Button
            title={cash > 0 ? t('donor.donate', { amount: formatPHP(cash) }) : t('donor.pledge')}
            variant="cta"
            className="flex-1"
            loading={busy}
            onPress={submit}
            testID="donate-submit"
          />
        </>
      }
      testID="donate-schedule"
    >
      <Stepper step={2} total={3} label={t('donor.step2')} />

      {hasGoods ? (
        <Card className="gap-3">
          <View className="flex-row items-center gap-2">
            <Icon name="calendar" size={20} color="primary" />
            <Text variant="body" weight="semibold">
              {t(`donor.schedule.${draft.deliveryMethod}`)}
            </Text>
          </View>
          {slots.isPending ? (
            <Skeleton height={56} radius={10} />
          ) : slots.isError ? (
            <EmptyState
              compact
              icon="offline"
              tone="muted"
              title={t('common.errorTitle')}
              action={{ label: t('common.retry'), onPress: () => slots.refetch() }}
            />
          ) : (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-2"
                accessibilityRole="radiogroup"
              >
                {slots.data?.map((d) => {
                  const selected = d.date === draft.date;
                  const open = d.times.some((x) => x.available);
                  const [wd = '', , dd = ''] = formatDayDate(`${d.date}T12:00:00+08:00`).split(' ');
                  return (
                    <Pressable
                      key={d.date}
                      accessibilityRole="radio"
                      accessibilityState={{ selected, disabled: !open }}
                      accessibilityLabel={formatDayDate(`${d.date}T12:00:00+08:00`)}
                      disabled={!open}
                      onPress={() => update({ date: d.date, slotId: null, slotLabel: null })}
                      className={cn(
                        'min-h-14 w-14 items-center justify-center rounded-[10px] py-2',
                        selected ? 'bg-primary' : 'bg-bg',
                        !open && 'opacity-40',
                      )}
                      testID={`slot-day-${d.date}`}
                    >
                      <Text variant="caption" tone={selected ? 'inverse' : 'secondary'}>
                        {wd}
                      </Text>
                      <Text
                        variant="subhead"
                        weight="semibold"
                        tone={selected ? 'inverse' : 'default'}
                      >
                        {dd}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              {day ? (
                <View className="flex-row flex-wrap gap-2">
                  {day.times.map((s) => (
                    <Chip
                      key={s.id}
                      role="radio"
                      label={s.available ? s.label : `${s.label} · ${t('donor.full')}`}
                      selected={draft.slotId === s.id}
                      onPress={() => s.available && update({ slotId: s.id, slotLabel: s.label })}
                      className={cn(!s.available && 'opacity-40')}
                      testID={`slot-time-${s.id}`}
                    />
                  ))}
                </View>
              ) : (
                <Text variant="footnote" tone="secondary">
                  {t('donor.noSlots')}
                </Text>
              )}
              {errors.slotId ? (
                <Text variant="label" tone="danger">
                  {errors.slotId}
                </Text>
              ) : null}
            </>
          )}
        </Card>
      ) : null}

      {draft.mode === 'cash' ? (
        <Card className="gap-3">
          <View className="flex-row items-center gap-2">
            <Icon name="wallet" size={20} color="primary" />
            <Text variant="body" weight="semibold" className="flex-1">
              {t('donor.cashAmount')}
            </Text>
          </View>
          <ChipGroup<string>
            value={draft.cashPreset === null ? null : String(draft.cashPreset)}
            onChange={(v) => update({ cashPreset: v === 'other' ? 'other' : Number(v) })}
            options={[
              ...CASH_PRESETS.map((n) => ({
                value: String(n),
                label: formatPHP(n).replace('.00', ''),
              })),
              { value: 'other', label: t('donor.other') },
            ]}
            testID="cash-presets"
          />
          {draft.cashPreset === 'other' ? (
            <TextField
              label={t('donor.otherAmount')}
              value={draft.cashOther}
              onChangeText={(cashOther) => update({ cashOther: cashOther.replace(/[^\d.]/g, '') })}
              keyboardType="decimal-pad"
              left={
                <Text variant="callout" tone="secondary">
                  ₱
                </Text>
              }
              testID="cash-other"
            />
          ) : null}
          {errors.cashAmount ? (
            <Text variant="label" tone="danger">
              {errors.cashAmount}
            </Text>
          ) : null}
          {cash > 0 ? (
            <View className="gap-2" accessibilityRole="radiogroup">
              <FieldLabel>{t('donor.paymentMethod')}</FieldLabel>
              {PAYMENT_METHODS.map((m) => (
                <OptionCard
                  key={m.value}
                  icon={m.icon}
                  title={methodLabel(m.value)}
                  subtitle={methodHint(m.value)}
                  selected={draft.paymentMethod === m.value}
                  onPress={() => update({ paymentMethod: m.value })}
                  testID={`pay-${m.value}`}
                />
              ))}
              {errors.paymentMethod ? (
                <Text variant="label" tone="danger">
                  {errors.paymentMethod}
                </Text>
              ) : null}
            </View>
          ) : draft.cashPreset !== null ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => update({ cashPreset: null, cashOther: '' })}
              className="min-h-11 justify-center self-start"
            >
              <Text variant="footnote" weight="medium" tone="primary">
                {t('common.clear')}
              </Text>
            </Pressable>
          ) : null}
        </Card>
      ) : null}

      <Card variant="flat" className="gap-1.5">
        <Text variant="footnote" weight="semibold">
          {t('donor.summary')}
        </Text>
        {target ? (
          <>
            <KeyValue label={t('give.summaryBarangay')} value={target.barangayName} />
            {target.purokName ? (
              <KeyValue label={t('give.summaryPurok')} value={target.purokName} />
            ) : null}
            {target.kind === 'need' ? (
              <>
                <KeyValue
                  label={t('give.summaryNeed')}
                  value={`#${target.requestCode} · ${target.description ?? ''}`}
                />
                <KeyValue
                  label={t('give.summaryCovers')}
                  value={`${draft.requestQuantity} ${unitLabel(target.unit)}`}
                  tone="primary"
                />
              </>
            ) : null}
          </>
        ) : null}
        <KeyValue label={t('donor.sumGoods')} value={goodsSummary || t('donor.sumNone')} />
        <KeyValue
          label={t('donor.sumCash')}
          value={cash > 0 ? formatPHP(cash) : t('donor.sumNone')}
        />
        {hasGoods ? (
          <KeyValue
            label={t('donor.delivery')}
            value={
              draft.date
                ? `${formatDayDate(`${draft.date}T12:00:00+08:00`)}${draft.slotLabel ? ` · ${draft.slotLabel}` : ''}`
                : t('donor.sumNone')
            }
          />
        ) : null}
      </Card>

      <PaymentOverlays payment={payment} />
    </Screen>
  );
}
