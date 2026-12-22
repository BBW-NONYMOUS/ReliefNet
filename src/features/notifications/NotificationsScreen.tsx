import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Linking, SectionList, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/domain';
import { AssetImage } from '@/components/illustrations/AssetImage';
import { Button as RNRButton } from '@/components/reusables/button';
import { Text as RNRText } from '@/components/reusables/text';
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
    <View className="gap-3 pb-1">
      <View className="min-h-16 flex-row items-center gap-3 rounded-card border border-primary/20 bg-primary-light px-4 py-3">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-card">
          <Icon name="bell" size={20} color="primary" />
        </View>
        <View className="flex-1 gap-0.5">
          <Text variant="footnote" weight="semibold" className="text-primary-dark">
            {t('notifications.soundAlerts')}
          </Text>
          <Text variant="caption" tone="secondary">
            {t('notifications.soundAlertsHint')}
          </Text>
        </View>
        <Toggle
          accessibilityLabel={t('notifications.soundAlerts')}
          value={prefs.data?.soundAlerts ?? true}
          disabled={!prefs.data}
          onValueChange={(soundAlerts) => updatePrefs.mutate({ soundAlerts })}
          testID="sound-alerts-toggle"
        />
      </View>
      {permission === 'denied' ? (
        <PressableScale accessibilityRole="button" onPress={() => Linking.openSettings()}>
          <View
            role="alert"
            className="min-h-12 flex-row items-center gap-3 rounded-card border border-warning/30 bg-warning-light px-4 py-3"
          >
            <Icon name="alert" size={20} color="warning-ink" />
            <Text variant="label" tone="warning" className="flex-1">
              {t('notifications.permissionOff')}
            </Text>
            <Text variant="label" weight="semibold" tone="warning">
              {t('notifications.openSettings')}
            </Text>
            <Icon name="chevronRight" size={16} color="warning-ink" />
          </View>
        </PressableScale>
      ) : null}
    </View>
  );

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }} testID="notifications-screen">
      <AppHeader
        title={t('notifications.title')}
        onBack={asTab ? null : undefined}
        right={
          unread ? (
            <RNRButton
              variant="link"
              size="sm"
              accessibilityRole="button"
              onPress={() => markRead.mutate(undefined)}
              className="h-auto min-h-12 border-0 px-2"
              testID="mark-all-read"
            >
              <RNRText className="font-semibold text-[14px] leading-5 text-primary">
                {t('notifications.markAllRead')}
              </RNRText>
            </RNRButton>
          ) : null
        }
      />
      <QueryView
        query={notifications}
        loading={
          <View className="gap-3 px-4">
            {header}
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </View>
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
              <RNRText
                role="heading"
                className="pt-3 font-semibold text-[13px] uppercase leading-[18px] tracking-lg text-text-secondary"
              >
                {section.title}
              </RNRText>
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
        <View className="flex-1 gap-1">
          <View className="flex-row items-center justify-between gap-2">
            {n.status ? <StatusBadge status={n.status} /> : <View />}
            <Text variant="caption" tone="secondary">
              {formatRelative(n.createdAt)}
            </Text>
          </View>
          <Text variant="body" weight={n.readAt ? 'medium' : 'semibold'}>
            {n.title}
          </Text>
          <Text variant="label" tone="secondary">
            {n.body}
          </Text>
        </View>
        {!n.readAt ? <View className="mt-1 h-2.5 w-2.5 rounded-full bg-danger" /> : null}
      </PressableScale>
    </ReanimatedSwipeable>
  );
}
