import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { AppHeader } from '@/components/domain';
import { Card, Icon, ListItem, QueryView, Screen, SkeletonRow, Text } from '@/components/ui';
import { useBeneficiaries, useDonation } from '@/features/donor/hooks';
import { membersLabel } from '@/features/shared/labels';
import { useT } from '@/i18n';
import { formatDateTime } from '@/lib/format';

export default function Beneficiaries() {
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const donation = useDonation(id);
  const beneficiaries = useBeneficiaries(id);
  const d = donation.data;

  return (
    <Screen
      header={
        <AppHeader
          title={t('donor.beneficiaries')}
          subtitle={
            d
              ? t('donor.beneficiariesSub', {
                  code: d.code,
                  done: d.packsDistributed,
                  total: d.packsTotal,
                })
              : undefined
          }
        />
      }
      refreshing={beneficiaries.isRefetching}
      onRefresh={() => {
        beneficiaries.refetch();
        donation.refetch();
      }}
      contentClassName="gap-3"
      testID="beneficiaries-screen"
    >
      <Card variant="flat" className="flex-row items-start gap-2.5">
        <Icon name="shield" size={18} color="text-secondary" />
        <Text variant="footnote" tone="secondary" className="flex-1">
          {t('donor.privacyNote')}
        </Text>
      </Card>
      <QueryView
        query={beneficiaries}
        loading={
          <>
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </>
        }
        isEmpty={(list) => list.length === 0}
        empty={{
          icon: 'users',
          tone: 'muted',
          title: t('donor.noBeneficiaries'),
          body: t('donor.noBeneficiariesBody'),
        }}
      >
        {(list) =>
          list.map((b) => (
            <ListItem
              key={b.householdCode}
              testID={`beneficiary-${b.householdCode}`}
              icon="user"
              iconTint={b.deliveredAt ? 'success' : 'muted'}
              title={t('donor.household', { code: b.householdCode })}
              subtitle={[
                b.purokName,
                membersLabel(b.members),
                b.deliveredAt ? formatDateTime(b.deliveredAt) : t('donor.notSigned'),
              ].join(' · ')}
              trailing={
                b.signed ? (
                  <View
                    className="flex-row items-center gap-1"
                    accessibilityLabel={t('donor.signed')}
                  >
                    <Icon name="checkCircle" size={16} color="success" />
                    <Text variant="label" weight="semibold" tone="success">
                      {t('donor.signed')}
                    </Text>
                  </View>
                ) : (
                  <View className="rounded-pill bg-muted px-2.5 py-1">
                    <Text variant="label" weight="semibold" tone="secondary">
                      {t('status.Waiting')}
                    </Text>
                  </View>
                )
              }
            />
          ))
        }
      </QueryView>
    </Screen>
  );
}
