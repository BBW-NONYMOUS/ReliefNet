import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { BrandHeader } from '@/components/domain';
import { VerifiedBadge } from '@/components/reacticx/pieces/verified-badge';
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
import { colors } from '@/theme/tokens';

/**
 * Profile in the Reacticx profile-settings-v3 layout: a tappable profile card
 * (opens Edit profile) over the brand band, number tiles, the emergency
 * hotline as the gradient "promo" card, then grouped settings rows.
 */

export function ProfileScreen() {
  const { t, language } = useT();
  const user = useUser();
  const { barangay, purokName } = useUserPlace();
  const [editing, setEditing] = useState(false);
  if (!user) return null;
  const isResident = user.role === 'resident';

  // for this was brgy hotline, but now we use the barangay hotline from the user place, or fallback to the env variable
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
      hero={<BrandHeader size="lg" overlap={56} title={t('nav.profile')} />}
      heroOverlap={56}
      tabBarInset
      contentClassName="gap-3.5"
      testID="profile-screen"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${user.fullName}, ${t('profile.editProfile')}`}
        onPress={() => setEditing(true)}
        style={styles.card}
        className="flex-row items-center gap-3.5 p-4 active:bg-muted"
        testID="profile-edit"
      >
        <Avatar name={user.fullName} uri={user.avatarUrl} size={56} />
        <View className="flex-1 gap-0.5">
          {user.verified ? (
            <VerifiedBadge.Root
              palette={{ surface: 'transparent', border: 'transparent', name: colors.text, check: colors.primary, checkMark: colors.inverse }}
              borderWidth={0}
              gap={6}
              style={styles.verifiedRow}
            >
              <VerifiedBadge.Name numberOfLines={1} style={styles.name}>
                {user.fullName}
              </VerifiedBadge.Name>
              <VerifiedBadge.Check size={18} label={t('status.Verified')} />
            </VerifiedBadge.Root>
          ) : (
            <Text variant="headline" display="bold" numberOfLines={1}>
              {user.fullName}
            </Text>
          )}
          <Text variant="label" tone="secondary" numberOfLines={2}>
            {isResident
              ? t('profile.residentOf', { purok: purokName, barangay: barangay?.name ?? '' })
              : t('profile.donorOf', { barangay: barangay?.name ?? '' })}
          </Text>
        </View>
        <View className="h-9 w-9 items-center justify-center rounded-full bg-primary-light">
          <Icon name="pen" size={16} color="primary" />
        </View>
      </Pressable>

      {/* Stats Card */}
      
      {isResident ? (

      // Resident stats: household members and vulnerable members
      <StatsCard
          stats={[
            { value: String(user.householdMembers ?? 1), label: t('profile.householdMembers') },
            { value: String(user.vulnerableMembers ?? 0), label: t('profile.vulnerableMembers') },
          ]}
        />
      ) : (
        <DonorImpact />
      )}
{/* ----------------------------------------------------------------- */}


      {!user.verified ? (
        <StatusBadge status="Pending" label={t('profile.notVerified')} className="ml-1" />
      ) : null}

{/* Emergency Hotline */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('profile.emergencyHotlines')}, ${formatPhMobile(hotline)}`}
        onPress={() => Linking.openURL(`tel:${hotline}`)}
        className="active:opacity-90"
        testID="profile-hotline"
      >
        <LinearGradient
          colors={[colors.danger, colors['danger-ink']]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.promo}
        >
          <View className="h-11 w-11 items-center justify-center rounded-full bg-white/20">
            <Icon name="phone" size={20} color="inverse" />
          </View>

          <View className="flex-1">
            <Text variant="body" weight="bold" tone="inverse">
              {t('profile.emergencyHotlines')}
            </Text>
            <Text variant="label" tone="inverseSecondary">
              {t('profile.emergencyHotlinesHint', { number: formatPhMobile(hotline) })}
            </Text>
          </View>
          
          <View className="h-8 flex-row items-center gap-1 rounded-full bg-white px-3">
            <Icon name="phone" size={14} color="danger-ink" />
            <Icon name="chevronRight" size={14} color="danger-ink" />
          </View>
        
        </LinearGradient>
      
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
    <View style={styles.card} className="flex-row px-2 py-3.5" testID="profile-stats">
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
    </View>
  );
}

function DonorImpact() {
  const { t } = useT();
  const impact = useImpact();
  if (!impact.data) {
    return (
      <View style={styles.card} className="p-3.5">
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
      <View className="gap-4 px-5 pb-2">
        <TextField
          label={t('auth.fullName')}
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
        />
        <TextField label={t('profile.address')} value={address} onChangeText={setAddress} />
        {isResident ? (
          <>
            <View className="flex-row items-center justify-between gap-3">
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
            </View>
            <View className="flex-row items-center justify-between gap-3">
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
            </View>
          </>
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  // profile-settings-v3 card: 20px continuous (squircle) corners, hairline border.
  card: {
    overflow: 'hidden',
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  promo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 18,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  verifiedRow: { alignSelf: 'flex-start', paddingHorizontal: 0, paddingVertical: 0 },
  name: { fontSize: 18, lineHeight: 24, fontFamily: 'PlusJakartaSans_700Bold', flexShrink: 1 },
});
