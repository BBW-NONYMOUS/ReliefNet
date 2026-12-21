import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Linking, SectionList, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/domain';
import { Alert, AlertIcon, AlertText } from '@/components/gluestack/alert';
import { Button as GSButton, ButtonText } from '@/components/gluestack/button';
import { Heading } from '@/components/gluestack/heading';
import { HStack } from '@/components/gluestack/hstack';
import { AlertCircleIcon, BellIcon } from '@/components/gluestack/icon';
import { VStack } from '@/components/gluestack/vstack';
import { AssetImage } from '@/components/illustrations/AssetImage';
import {
  EmptyState,
  Icon,
  PressableScale,
  QueryView,
  SkeletonRow,
  StatusBadge,
  Text,
  Toggle,
} from '@/components/ui';
import { useAuthStore } from '@/features/auth/store';
import { useT } from '@/i18n';
import { cn } from '@/lib/cn';
import { dayBucket, formatRelative } from '@/lib/format';
import {
  getNotificationPermission,
  notificationHref,
  notificationMeta,
  type PermissionState,
} from '@/services/notifications';


import {
  useDismissNotification,
  useMarkRead,
  useNotifications,
  usePreferences,
  useUpdatePreferences,
} from './hooks';

import type { ReliefnetAssetName } from '@/assets/reliefnet';
import type { AppNotification } from '@/types/domain';

const tintBg = {
  danger: 'bg-danger-light',
  primary: 'bg-primary-light',
  success: 'bg-success-light',
  warning: 'bg-warning-light',
} as const;

export function NotificationsScreen({ asTab }: { asTab?: boolean }) {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const role = useAuthStore((s) => s.user?.role);
  const notifications = useNotifications();
  const prefs = usePreferences();
  const updatePrefs = useUpdatePreferences();
  const markRead = useMarkRead();
  const dismiss = useDismissNotification();
  const [permission, setPermission] = useState<PermissionState>('granted');

  useFocusEffect(
    useCallback(() => {
      getNotificationPermission()
        .then(setPermission)
        .catch(() => {});
    }, []),
  );

  const sections = useMemo(() => {
    const groups: Record<'today' | 'yesterday' | 'earlier', AppNotification[]> = {
      today: [],
      yesterday: [],
      earlier: [],
    };
    for (const n of notifications.data ?? []) groups[dayBucket(n.createdAt)].push(n);
    return (['today', 'yesterday', 'earlier'] as const)
      .filter((k) => groups[k].length)
      .map((k) => ({ key: k, title: t(`notifications.${k}`), data: groups[k] }));
  }, [notifications.data, t]);

  const unread = notifications.data?.some((n) => !n.readAt);

  const open = (n: AppNotification) => {
    if (!n.readAt) markRead.mutate([n.id]);
    const href = notificationHref(n, role);
    if (href) router.push(href);
  };

  const header = (
    <VStack space="md" className="pb-1">
      <Alert
        variant="default"
        className="min-h-16 items-center gap-3 rounded-xl bg-primary-light px-3.5 py-3"
      >
        <AlertIcon as={BellIcon} className="mt-0 h-[22px] w-[22px] text-primary" />
        <VStack className="flex-1">
          <AlertText className="font-semibold text-[14px] leading-5 text-primary">
            {t('notifications.soundAlerts')}
          </AlertText>
          <AlertText className="text-[12px] leading-4 text-text-secondary">
            {t('notifications.soundAlertsHint')}
          </AlertText>
        </VStack>
        <Toggle
          accessibilityLabel={t('notifications.soundAlerts')}
          value={prefs.data?.soundAlerts ?? true}
          disabled={!prefs.data}
          onValueChange={(soundAlerts) => updatePrefs.mutate({ soundAlerts })}
          testID="sound-alerts-toggle"
        />
      </Alert>
      {permission === 'denied' ? (
        <PressableScale accessibilityRole="button" onPress={() => Linking.openSettings()}>
          <Alert
            variant="default"
            className="min-h-12 items-center gap-3 rounded-xl bg-warning-light px-3.5 py-3"
          >
            <AlertIcon as={AlertCircleIcon} className="mt-0 h-5 w-5 text-warning" />
            <AlertText className="flex-1 text-[13px] leading-[18px] text-warning-ink">
              {t('notifications.permissionOff')}
            </AlertText>
            <AlertText className="font-semibold text-[13px] leading-[18px] text-warning-ink">
              {t('notifications.openSettings')}
            </AlertText>
          </Alert>
        </PressableScale>
      ) : null}
    </VStack>
  );

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }} testID="notifications-screen">
      <AppHeader
        title={t('notifications.title')}
        onBack={asTab ? null : undefined}
        right={
          unread ? (
            <GSButton
              variant="link"
              size="sm"
              accessibilityRole="button"
              onPress={() => markRead.mutate(undefined)}
              className="min-h-11 px-2"
              testID="mark-all-read"
            >
              <ButtonText className="font-semibold text-[13px] leading-[18px] text-primary">
                {t('notifications.markAllRead')}
              </ButtonText>
            </GSButton>
          ) : null
        }
      />
      <QueryView
        query={notifications}
        loading={
          <VStack space="md" className="px-4">
            {header}
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </VStack>
        }
      >
        {() => (
          <SectionList
            sections={sections}
            keyExtractor={(n) => n.id}
            stickySectionHeadersEnabled={false}
            refreshing={notifications.isRefetching}
            onRefresh={() => notifications.refetch()}
            contentContainerClassName="gap-2.5 px-4"
            contentContainerStyle={{ paddingBottom: asTab ? 24 : insets.bottom + 24 }}
            ListHeaderComponent={header}
            ListEmptyComponent={
              <EmptyState
                icon="bell"
                tone="muted"
                title={t('notifications.empty')}
                body={t('notifications.emptyBody')}
              />
            }
            renderSectionHeader={({ section }) => (
              <Heading
                size="xs"
                className="pt-2 font-semibold text-[13px] leading-[18px] text-text-secondary"
              >
                {section.title}
              </Heading>
            )}
            renderItem={({ item }) => (
              <NotificationRow
                n={item}
                onPress={() => open(item)}
                onDismiss={() => dismiss.mutate(item.id)}
              />
            )}
          />
        )}
      </QueryView>
    </View>
  );
}

function NotificationRow({
  n,
  onPress,
  onDismiss,
}: {
  n: AppNotification;
  onPress: () => void;
  onDismiss: () => void;
}) {
  const { t } = useT();
  const meta = notificationMeta[n.type];
  const artwork: ReliefnetAssetName =
    n.type === 'disaster_alert'
      ? 'notif_alert'
      : n.status === 'Delivered' || n.status === 'Completed'
        ? 'notif_delivered'
        : n.status === 'In Transit' || n.status === 'Distributing'
          ? 'notif_on_the_way'
          : n.type === 'donation_status'
            ? 'notif_donation_received'
            : 'notif_new_request';
  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={60}
      overshootRight={false}
      onSwipeableOpen={onDismiss}
      renderRightActions={() => (
        <View className="ml-2 w-24 items-center justify-center rounded-xl bg-danger">
          <Icon name="trash" size={20} color="inverse" />
          <Text variant="label" weight="semibold" tone="inverse">
            {t('notifications.dismiss')}
          </Text>
        </View>
      )}
    >
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${n.readAt ? '' : `${t('common.unread')}. `}${n.title}. ${n.body}. ${formatRelative(n.createdAt)}`}
        accessibilityActions={[{ name: 'dismiss', label: t('notifications.dismiss') }]}
        onAccessibilityAction={(e) => e.nativeEvent.actionName === 'dismiss' && onDismiss()}
        onPress={onPress}
        className={cn(
          'flex-row gap-3 rounded-xl border bg-card p-3.5 shadow-xs',
          n.readAt ? 'border-border' : 'border-primary/30',
        )}
        testID={`notification-${n.id}`}
      >
        <View
          className={cn('h-10 w-10 items-center justify-center rounded-full', tintBg[meta.tint])}
        >
          <AssetImage name={artwork} width={32} height={32} />
        </View>
        <VStack space="xs" className="flex-1">
          <HStack space="sm" className="items-center justify-between">
            {n.status ? <StatusBadge status={n.status} /> : <View />}
            <Text variant="caption" tone="secondary">
              {formatRelative(n.createdAt)}
            </Text>
          </HStack>
          <Text variant="body" weight={n.readAt ? 'medium' : 'semibold'}>
            {n.title}
          </Text>
          <Text variant="label" tone="secondary">
            {n.body}
          </Text>
        </VStack>
        {!n.readAt ? <View className="mt-1 h-2.5 w-2.5 rounded-full bg-danger" /> : null}
      </PressableScale>
    </ReanimatedSwipeable>
  );
}
