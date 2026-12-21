import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { AppHeader } from '@/components/domain';
import { ReliefHero } from '@/components/domain/ReliefHero';
import {
  Button,
  Card,
  FieldLabel,
  Icon,
  OptionCard,
  type IconName,
  QuantityStepper,
  Screen,
  SegmentedControl,
  SelectField,
  Stepper,
  Text,
  TextField,
} from '@/components/ui';
import { useLocations } from '@/features/auth/hooks';
import { useUser } from '@/features/auth/store';
import {
  GOODS,
  acceptsSku,
  useDonationDraft,
  validateStep1,
  type DonationErrors,
  type DonationMode,
  type DonationTarget,
  type GoodsSku,
} from '@/features/donor/donation';
import { unitLabel } from '@/features/donor/give';
import { useCampaigns } from '@/features/donor/hooks';
import { useT } from '@/i18n';

import type { DeliveryMethod } from '@/types/domain';

const goodsIcons: Record<GoodsSku, IconName> = {
  rice: 'food',
  canned: 'food',
  water: 'water',
  hygiene_kits: 'medical',
  blankets: 'blankets',
  other: 'supplies',
};

/** Quantity a goods row jumps to when ticked. */
const DEFAULT_QTY: Record<GoodsSku, number> = {
  rice: 5,
  canned: 12,
  water: 6,
  hygiene_kits: 1,
  blankets: 1,
  other: 1,
};
const STEP: Record<GoodsSku, number> = {
  rice: 5,
  canned: 6,
  water: 6,
  hygiene_kits: 1,
  blankets: 1,
  other: 1,
};

export default function DonateType() {
  const { t } = useT();
  const user = useUser();
  const { draft, update, setQty } = useDonationDraft();
  const campaigns = useCampaigns({ sort: 'urgency' });
  const locations = useLocations();
  const [errors, setErrors] = useState<DonationErrors>({});

  const target = draft.target;
  const campaign = campaigns.data?.find((c) => c.id === draft.campaignId);
  const barangay = target
    ? locations.data?.find((b) => b.id === target.barangayId)
    : locations.data?.find((b) => b.name === campaign?.barangay);

  const campaignOptions = useMemo(
    () =>
      (campaigns.data ?? []).map((c) => ({
        value: c.id,
        label: c.title,
        description: c.subtitle,
      })),
    [campaigns.data],
  );

  const deliveryOptions: { value: DeliveryMethod; title: string; subtitle: string }[] = [
    {
      value: 'dropoff',
      title: t('donor.dropoff'),
      // Many barangays have no hall address on record yet; name the barangay instead of a blank.
      subtitle: barangay
        ? t('donor.dropoffHint', {
            hall: barangay.hallAddress || t('common.brgy', { name: barangay.name }),
            hours: barangay.hallHours ?? t('donor.hallHoursUnknown'),
          })
        : t('donor.dropoff'),
    },
    {
      value: 'pickup',
      title: t('donor.pickup'),
      subtitle: user?.address
        ? t('donor.pickupHint', { address: user.address })
        : t('donor.pickupNoAddress'),
    },
    { value: 'courier', title: t('donor.courier'), subtitle: t('donor.courierHint') },
  ];

  const next = () => {
    const e = validateStep1(draft);
    setErrors(e);
    if (Object.keys(e).length === 0) router.push('/donor/donate/schedule');
  };

  return (
    <Screen
      header={<AppHeader title={t('donor.donateTitle')} />}
      footer={
        <Button
          title={t('common.continue')}
          trailingIcon="chevronRight"
          onPress={next}
          testID="donate-continue"
        />
      }
      testID="donate-type"
    >
      <Stepper step={1} total={3} label={t('donor.step1')} />
      {target ? (
        <TargetCard
          target={target}
          quantity={draft.requestQuantity}
          onQuantity={(requestQuantity) => update({ requestQuantity })}
          error={errors.requestQuantity}
        />
      ) : (
        <ReliefHero
          artwork={draft.mode === 'goods' ? 'supplies' : 'donor'}
          title={t('visuals.donateTitle')}
          body={t('visuals.donateBody')}
        />
      )}

      <SegmentedControl<DonationMode>
        value={draft.mode}
        onChange={(mode) => {
          update({ mode });
          setErrors({});
        }}
        segments={[
          { value: 'goods', label: t('donor.reliefGoods') },
          { value: 'cash', label: t('donor.cashDigital') },
        ]}
        testID="donate-mode"
      />

      {draft.mode === 'goods' ? (
        <>
          <View className="gap-2">
            <FieldLabel>{t('donor.whatDonating')}</FieldLabel>
            {GOODS.map((sku) => {
              const qty = draft.items[sku];
              const suitable = acceptsSku(target, sku);
              // Unsuitable goods stay visible (so a ticked one can be removed) but are labelled.
              if (!suitable && qty === 0) {
                return (
                  <OptionCard
                    key={sku}
                    icon={goodsIcons[sku]}
                    variant="checkbox"
                    title={t(`donor.items.${sku}`)}
                    subtitle={t('give.notSuitable')}
                    selected={false}
                    onPress={() => {}}
                    className="opacity-50"
                    testID={`donate-item-${sku}`}
                  />
                );
              }
              return (
                <OptionCard
                  key={sku}
                  icon={goodsIcons[sku]}
                  variant="checkbox"
                  title={t(`donor.items.${sku}`)}
                  subtitle={suitable ? undefined : t('give.notSuitable')}
                  selected={qty > 0}
                  onPress={() => setQty(sku, qty > 0 ? 0 : DEFAULT_QTY[sku])}
                  quantity={{
                    value: qty,
                    onChange: (n) => setQty(sku, n),
                    step: STEP[sku],
                    max: 999,
                  }}
                  testID={`donate-item-${sku}`}
                >
                  {sku === 'other' ? (
                    <TextField
                      placeholder={t('donor.otherPlaceholder')}
                      value={draft.otherItem}
                      onChangeText={(otherItem) => update({ otherItem })}
                      error={errors.otherItem}
                      accessibilityLabel={t('donor.otherPlaceholder')}
                    />
                  ) : null}
                </OptionCard>
              );
            })}
            {errors.items ? (
              <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
                {errors.items}
              </Text>
            ) : null}
          </View>

          <View className="gap-2" accessibilityRole="radiogroup">
            <FieldLabel>{t('donor.deliveryMethod')}</FieldLabel>
            {deliveryOptions.map((o) => (
              <OptionCard
                key={o.value}
                title={o.title}
                subtitle={o.subtitle}
                selected={draft.deliveryMethod === o.value}
                onPress={() => update({ deliveryMethod: o.value, slotId: null, slotLabel: null })}
                testID={`donate-delivery-${o.value}`}
              />
            ))}
          </View>
        </>
      ) : (
        <Card variant="flat" className="flex-row items-start gap-3">
          <Icon name="wallet" size={22} color="primary" />
          <Text variant="footnote" tone="secondary" className="flex-1">
            {t('donor.cashOnlyNote')}
          </Text>
        </Card>
      )}

      {target ? null : (
        <SelectField
          label={t('donor.target')}
          placeholder={t('donor.chooseCampaign')}
          value={draft.campaignId}
          options={campaignOptions}
          loading={campaigns.isPending}
          error={errors.campaignId}
          onChange={(campaignId) =>
            update({ campaignId, date: null, slotId: null, slotLabel: null })
          }
          testID="donate-campaign"
        />
      )}
    </Screen>
  );
}

/** The need or area chosen in Give, and how much of a need this donation covers. */
function TargetCard({
  target,
  quantity,
  onQuantity,
  error,
}: {
  target: DonationTarget;
  quantity: number;
  onQuantity: (n: number) => void;
  error?: string;
}) {
  const { t } = useT();
  const place = [target.purokName, t('common.brgy', { name: target.barangayName })]
    .filter(Boolean)
    .join(', ');
  return (
    <Card className="gap-3" testID="donate-target">
      <View className="flex-row items-start gap-3">
        <Icon name={target.kind === 'need' ? 'handHeart' : 'pin'} size={22} color="primary" />
        <View className="flex-1 gap-0.5">
          <Text variant="label" tone="secondary">
            {t('give.target')}
          </Text>
          <Text variant="callout" weight="semibold">
            {target.kind === 'need'
              ? `#${target.requestCode} · ${target.description ?? ''}`
              : place}
          </Text>
          {target.kind === 'need' ? (
            <Text variant="footnote" tone="secondary">
              {place}
            </Text>
          ) : null}
        </View>
        <Button
          title={t('give.change')}
          variant="ghost"
          size="sm"
          block={false}
          onPress={() => router.back()}
        />
      </View>
      {target.kind === 'need' ? (
        <View className="gap-1.5">
          <FieldLabel>{t('give.coverLabel')}</FieldLabel>
          <QuantityStepper
            value={quantity}
            onChange={onQuantity}
            min={1}
            max={Math.max(1, target.remaining ?? 1)}
            label={t('give.coverLabel')}
            testID="donate-cover"
          />
          <Text variant="label" tone="secondary">
            {t('give.coverHint', { count: target.remaining ?? 0, unit: unitLabel(target.unit) })}
          </Text>
          {error ? (
            <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}
