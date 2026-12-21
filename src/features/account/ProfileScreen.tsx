import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { BrandHeader } from '@/components/domain';
import { HStack } from '@/components/gluestack/hstack';
import { VStack } from '@/components/gluestack/vstack';
import {
  Avatar,
  Button,
  Icon,
  KeyValue,
  ListGroup,
  ListRow,
  QuantityStepper,
  Screen,
  Sheet,
  Skeleton,
  StatusBadge,
  Text,
  TextField,
  toast,
} from '@/components/ui';
import { dialog } from '@/components/ui/dialogStore';
import { signOutEverywhere, useUpdateProfile, useUserPlace } from '@/features/auth/hooks';
import { useUser } from '@/features/auth/store';
import { useImpact } from '@/features/donor/hooks';
import { useT } from '@/i18n';
import { env } from '@/lib/env';
import { formatPHPCompact } from '@/lib/format';
import { formatPhMobile } from '@/lib/phone';
import { ApiError } from '@/services/api';

export function ProfileScreen() {
  const { t, language } = useT();
  const user = useUser();
  const { barangay, purokName } = useUserPlace();
  const [editing, setEditing] = useState(false);
  if (!user) return null;
  const isResident = user.role === 'resident';
  const hotline = barangay?.hotline ?? env.barangayHotline;

  const confirmLogout = () =>
    dialog.confirm({
      title: t('profile.logOutConfirm'),
      message: t('profile.logOutBody'),
      primary: {
        label: t('profile.logOut'),
        icon: 'logOut',
        destructive: true,
        onPress: () => signOutEverywhere(),
      },
      secondary: { label: t('common.cancel') },
    });

  return (
    <Screen
      hero={
        <BrandHeader
          size="lg"
          overlap={32}
          title={user.fullName}
          subtitle={
            isResident
              ? t('profile.residentOf', { purok: purokName, barangay: barangay?.name ?? '' })
              : t('profile.donorOf', { barangay: barangay?.name ?? '' })
          }
          leading={
            <View>
              <Avatar name={user.fullName} uri={user.avatarUrl} size={64} ring />
              {user.verified ? (
                <View
                  accessible
                  accessibilityRole="image"
                  accessibilityLabel={t('status.Verified')}
                  className="absolute -bottom-1 -right-1.5 h-6 w-6 items-center justify-center rounded-full border-2 border-primary bg-success"
                >
                  <Icon name="check" size={12} color="inverse" strokeWidth={3.5} />
                </View>
              ) : null}
            </View>
          }
          action={{
            icon: 'pen',
            label: t('profile.editProfile'),
            onPress: () => setEditing(true),
            testID: 'profile-edit',
          }}
        />
      }
      heroOverlap={32}
      tabBarInset
      contentClassName="gap-3"
      testID="profile-screen"
    >
      {isResident ? (
        <StatsCard
          stats={[
            { value: String(user.householdMembers ?? 1), label: t('profile.householdMembers') },
            { value: String(user.vulnerableMembers ?? 0), label: t('profile.vulnerableMembers') },
          ]}
        />
      ) : (
        <DonorImpact />
      )}

      {!user.verified ? (
        <StatusBadge status="Pending" label={t('profile.notVerified')} className="ml-1" />
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('profile.emergencyHotlines')}, ${formatPhMobile(hotline)}`}
        onPress={() => Linking.openURL(`tel:${hotline}`)}
        className="min-h-14 flex-row items-center gap-3 rounded-card border border-danger/20 bg-danger-light px-3.5 py-2 active:opacity-80"
        testID="profile-hotline"
      >
        <View className="h-9 w-9 items-center justify-center rounded-full bg-danger">
          <Icon name="phone" size={18} color="inverse" />
        </View>
        <View className="flex-1">
          <Text variant="body" weight="bold" tone="danger">
            {t('profile.emergencyHotlines')}
          </Text>
          <Text variant="label" tone="danger">
            {t('profile.emergencyHotlinesHint', { number: formatPhMobile(hotline) })}
          </Text>
        </View>
      </Pressable>

      <ListGroup title={t('profile.account')}>
        <View className="gap-3 px-3.5 py-3.5">
          <KeyValue label={t('profile.mobile')} value={formatPhMobile(user.mobile)} />
          {user.email ? <KeyValue label="Email" value={user.email} /> : null}
          {user.address ? <KeyValue label={t('profile.address')} value={user.address} /> : null}
        </View>
      </ListGroup>

      <ListGroup title={t('profile.activity')}>
        {isResident ? (
          <ListRow
            icon="list"
            label={t('nav.requests')}
            onPress={() => router.navigate('/resident/requests')}
          />
        ) : (
          <ListRow
            icon="truck"
            label={t('donor.myDonations')}
            onPress={() => router.navigate('/donor/tracking')}
          />
        )}
        <ListRow
          icon="bell"
          label={t('profile.notifSettings')}
          hint={t('profile.notifSettingsHint')}
          onPress={() => router.push('/notifications')}
        />
      </ListGroup>

      <ListGroup title={t('profile.settings')}>
        <ListRow
          icon="globe"
          label={t('profile.language')}
          value={language === 'fil' ? 'Filipino' : 'English'}
          onPress={() => router.push('/settings')}
        />
        <ListRow
          icon="shield"
          label={t('profile.privacy')}
          hint={t('profile.privacyHint')}
          onPress={() => router.push('/settings')}
        />
        <ListRow
          icon="logOut"
          label={t('profile.logOut')}
          tone="danger"
          onPress={confirmLogout}
          testID="logout"
        />
      </ListGroup>

      <EditProfileSheet visible={editing} onClose={() => setEditing(false)} />
    </Screen>
  );
}

/** Number tiles in one flat card, overlapping the blue band. */
function StatsCard({ stats }: { stats: { value: string; label: string }[] }) {
  return (
    <HStack
      className="rounded-card border border-border bg-card px-2 py-3.5"
      testID="profile-stats"
    >
      {stats.map((s, i) => (
        <View
          key={s.label}
          accessible
          accessibilityLabel={`${s.value} ${s.label}`}
          className={
            i < stats.length - 1
              ? 'flex-1 items-center border-r border-muted px-1'
              : 'flex-1 items-center px-1'
          }
        >
          <Text
            variant="title3"
            display
            tone="primary"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {s.value}
          </Text>
          <Text variant="label" tone="secondary" className="text-center">
            {s.label}
          </Text>
        </View>
      ))}
    </HStack>
  );
}

function DonorImpact() {
  const { t } = useT();
  const impact = useImpact();
  if (!impact.data) {
    return (
      <View className="rounded-card border border-border bg-card p-3.5">
        <Skeleton height={48} radius={8} />
      </View>
    );
  }
  const i = impact.data;
  return (
    <StatsCard
      stats={[
        { value: String(i.donations), label: t('donor.statDonations') },
        { value: String(i.familiesHelped), label: t('donor.statFamilies') },
        { value: formatPHPCompact(i.totalGiven), label: t('donor.statGiven') },
      ]}
    />
  );
}

function EditProfileSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useT();
  const user = useUser();
  const update = useUpdateProfile();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [members, setMembers] = useState(user?.householdMembers ?? 1);
  const [vulnerable, setVulnerable] = useState(user?.vulnerableMembers ?? 0);
  if (!user) return null;
  const isResident = user.role === 'resident';

  const save = () =>
    update.mutate(
      {
        fullName: fullName.trim(),
        address: address.trim(),
        ...(isResident
          ? { householdMembers: members, vulnerableMembers: Math.min(vulnerable, members) }
          : {}),
      },
      {
        onSuccess: () => {
          toast.success(t('profile.profileSaved'));
          onClose();
        },
        onError: (e) =>
          dialog.error(t('common.errorTitle'), e instanceof ApiError ? e.message : undefined),
      },
    );

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('profile.editProfile')}
      footer={
        <Button
          title={t('common.save')}
          loading={update.isPending}
          disabled={fullName.trim().length < 3}
          onPress={save}
        />
      }
    >
      <VStack space="lg" className="px-5 pb-2">
        <TextField
          label={t('auth.fullName')}
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
        />
        <TextField label={t('profile.address')} value={address} onChangeText={setAddress} />
        {isResident ? (
          <>
            <HStack space="md" className="items-center justify-between">
              <Text variant="body" weight="medium" className="flex-1">
                {t('profile.householdMembers')}
              </Text>
              <QuantityStepper
                label={t('profile.householdMembers')}
                value={members}
                min={1}
                max={50}
                onChange={setMembers}
              />
            </HStack>
            <HStack space="md" className="items-center justify-between">
              <Text variant="body" weight="medium" className="flex-1">
                {t('profile.vulnerableMembers')}
              </Text>
              <QuantityStepper
                label={t('profile.vulnerableMembers')}
                value={vulnerable}
                min={0}
                max={members}
                onChange={setVulnerable}
              />
            </HStack>
          </>
        ) : null}
      </VStack>
    </Sheet>
  );
}
