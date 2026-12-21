import { router } from 'expo-router';
import { useState } from 'react';

import { AppHeader } from '@/components/domain';
import { Divider } from '@/components/gluestack/divider';
import { Heading } from '@/components/gluestack/heading';
import { HStack } from '@/components/gluestack/hstack';
import { VStack } from '@/components/gluestack/vstack';
import {
  Avatar,
  Button,
  Card,
  KeyValue,
  ListItem,
  QuantityStepper,
  Screen,
  Sheet,
  StatusBadge,
  Text,
  TextField,
  toast,
} from '@/components/ui';
import { dialog } from '@/components/ui/dialogStore';
import { signOutEverywhere, useUpdateProfile, useUserPlace } from '@/features/auth/hooks';
import { useUser } from '@/features/auth/store';
import { useT } from '@/i18n';
import { formatPhMobile } from '@/lib/phone';
import { ApiError } from '@/services/api';

export function ProfileScreen() {
  const { t } = useT();
  const user = useUser();
  const { barangay, purokName } = useUserPlace();
  const [editing, setEditing] = useState(false);
  if (!user) return null;
  const isResident = user.role === 'resident';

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
      header={<AppHeader title={t('profile.title')} onBack={null} />}
      tabBarInset
      testID="profile-screen"
    >
      <Card>
        <HStack space="lg" className="items-center">
          <Avatar name={user.fullName} uri={user.avatarUrl} size={56} />
          <VStack space="xs" className="flex-1">
            <Heading size="sm" className="font-semibold text-[16px] leading-[22px] text-text">
              {user.fullName}
            </Heading>
            <Text variant="footnote" tone="secondary">
              {isResident
                ? t('profile.residentOf', { purok: purokName, barangay: barangay?.name ?? '' })
                : t('profile.donorOf', { barangay: barangay?.name ?? '' })}
            </Text>
          </VStack>
          <StatusBadge
            status={user.verified ? 'Verified' : 'Pending'}
            label={user.verified ? undefined : t('profile.notVerified')}
          />
        </HStack>
      </Card>

      <Card className="gap-3">
        <KeyValue label={t('profile.mobile')} value={formatPhMobile(user.mobile)} />
        {user.email ? (
          <>
            <Divider />
            <KeyValue label="Email" value={user.email} />
          </>
        ) : null}
        {isResident ? (
          <>
            <Divider />
            <KeyValue
              label={t('profile.householdMembers')}
              value={String(user.householdMembers ?? 1)}
            />
            <Divider />
            <KeyValue
              label={t('profile.vulnerableMembers')}
              value={String(user.vulnerableMembers ?? 0)}
            />
          </>
        ) : null}
        {user.address ? (
          <>
            <Divider />
            <KeyValue label={t('profile.address')} value={user.address} />
          </>
        ) : null}
        <Button
          title={t('profile.editProfile')}
          variant="secondary"
          size="sm"
          leadingIcon="pen"
          className="mt-1"
          onPress={() => setEditing(true)}
        />
      </Card>

      <VStack space="sm">
        <ListItem
          icon="bell"
          title={t('profile.notifSettings')}
          subtitle={t('profile.notifSettingsHint')}
          onPress={() => router.push('/notifications')}
        />
        <ListItem
          icon="globe"
          title={t('profile.language')}
          subtitle={t('profile.languageHint')}
          onPress={() => router.push('/settings')}
        />
        <ListItem
          icon="shield"
          title={t('profile.privacy')}
          subtitle={t('profile.privacyHint')}
          onPress={() => router.push('/settings')}
        />
      </VStack>
      <Button
        title={t('profile.logOut')}
        variant="ghost"
        leadingIcon="logOut"
        onPress={confirmLogout}
        testID="logout"
      />

      <EditProfileSheet visible={editing} onClose={() => setEditing(false)} />
    </Screen>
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
