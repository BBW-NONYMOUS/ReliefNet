import * as Application from 'expo-application';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import type { Href } from 'expo-router';

import { t } from '@/i18n';
import { env } from '@/lib/env';
import type { AppNotification, NotificationType, Role } from '@/types/domain';

import { api } from './api';

/**
 * Objective 9: notifications with a sound alert.
 *
 * Android channels: `alerts` (MAX importance, custom alert.wav, long vibration,
 * DND bypass where the OS allows) and `updates` (default sound). Disaster alerts
 * go to `alerts`; everything else to `updates`. On iOS the alert sound is
 * bundled and used per-notification.
 */

export const ALERT_SOUND = 'alert.wav';

export interface NotificationMeta {
  channelId: 'alerts' | 'updates';
  tint: 'danger' | 'primary' | 'success' | 'warning';
  icon: 'alert' | 'clock' | 'heart' | 'info';
}

export const notificationMeta: Record<NotificationType, NotificationMeta> = {
  disaster_alert: { channelId: 'alerts', tint: 'danger', icon: 'alert' },
  request_status: { channelId: 'updates', tint: 'primary', icon: 'clock' },
  donation_status: { channelId: 'updates', tint: 'success', icon: 'heart' },
  general: { channelId: 'updates', tint: 'warning', icon: 'info' },
};

/**
 * Where tapping a notification goes, per role. `targetId` is a donation id for
 * donation_status, a request id for request_status and an incident (campaign)
 * id for disaster_alert and general.
 */
export function notificationHref(
  n: Pick<AppNotification, 'type' | 'targetId'>,
  role: Role | null | undefined,
): Href | null {
  const id = n.targetId;
  if (!id) return null;
  if (role === 'donor') {
    if (n.type === 'donation_status') return `/donor/donations/${id}`;
    if (n.type === 'request_status') return null;
    return `/donor/campaigns/${id}`;
  }
  if (n.type === 'donation_status') return null;
  if (n.type === 'request_status') return `/resident/requests/${id}`;
  return `/resident/incidents/${id}`;
}

let soundAlertsEnabled = true;
export function setSoundAlertsEnabled(v: boolean) {
  soundAlertsEnabled = v;
}

/** Foreground: no system banner (the app shows its own toast); sound only for disaster alerts. */
export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async (n) => {
      const type = (n.request.content.data?.type as NotificationType | undefined) ?? 'general';
      const urgent = type === 'disaster_alert';
      return {
        shouldShowBanner: false,
        shouldShowList: true,
        shouldPlaySound: urgent && soundAlertsEnabled,
        shouldSetBadge: true,
      };
    },
  });
}

export async function setupAndroidChannels() {
  if (process.env.EXPO_OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('alerts', {
    name: t('notifications.channelAlerts'),
    importance: Notifications.AndroidImportance.MAX,
    sound: ALERT_SOUND,
    vibrationPattern: [0, 600, 250, 600, 250, 600],
    enableVibrate: true,
    bypassDnd: true,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    lightColor: '#D1434C',
  });
  await Notifications.setNotificationChannelAsync('updates', {
    name: t('notifications.channelUpdates'),
    importance: Notifications.AndroidImportance.DEFAULT,
    // No `sound` key: the native channel manager uses the system default URI.
    // A string here is looked up as a raw resource, so 'default' logs
    // "Custom sound 'default' not found" and leaves the channel silent.
    lightColor: '#1D5FA6',
  });
}

export type PermissionState = 'granted' | 'denied' | 'undetermined';

export async function getNotificationPermission(): Promise<PermissionState> {
  const s = await Notifications.getPermissionsAsync();
  return s.granted ? 'granted' : s.canAskAgain ? 'undetermined' : 'denied';
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  const s = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: true, allowSound: true, allowCriticalAlerts: true },
  });
  return s.granted ? 'granted' : s.canAskAgain ? 'undetermined' : 'denied';
}

/**
 * Ask for permission, get the Expo push token and register it with the
 * backend. Runs on every launch so token rotations reach the server. Never
 * throws: push is best-effort and the in-app list still works without it.
 */
export async function registerForPush(): Promise<string | null> {
  try {
    await setupAndroidChannels();
    if (!Device.isDevice) return null;
    const perm = await requestNotificationPermission();
    if (perm !== 'granted') return null;
    if (!env.easProjectId) return null; // remote push needs an EAS project
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: env.easProjectId });
    await api.post('/me/devices', {
      token,
      platform: process.env.EXPO_OS,
      appVersion: Application.nativeApplicationVersion ?? env.appVersion,
    });
    return token;
  } catch {
    return null;
  }
}

/**
 * Show a system notification for an event that arrived without push (the
 * on-device demo API), using the same channel and sound as a real push.
 */
export async function presentLocal(n: AppNotification) {
  const meta = notificationMeta[n.type];
  const urgent = n.type === 'disaster_alert';
  await Notifications.scheduleNotificationAsync({
    content: {
      title: n.title,
      body: n.body,
      data: { type: n.type, targetId: n.targetId ?? null, id: n.id },
      sound: urgent && soundAlertsEnabled ? ALERT_SOUND : 'default',
      interruptionLevel: urgent ? 'timeSensitive' : 'active',
    },
    trigger: process.env.EXPO_OS === 'android' ? { channelId: meta.channelId } : null,
  }).catch(() => {});
}

export async function setBadgeCount(count: number) {
  await Notifications.setBadgeCountAsync(count).catch(() => false);
}
