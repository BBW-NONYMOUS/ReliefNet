import * as Sentry from '@sentry/react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { toast } from '@/components/ui/Toast';
import { signOutEverywhere } from '@/features/auth/hooks';
import { useAuthStore } from '@/features/auth/store';
import { createDonation, type DonationPayload } from '@/features/donor/api';
import {
  createAssistanceRequest,
  createIncident,
  type IncidentPayload,
  type RequestPayload,
} from '@/features/resident/api';
import { t } from '@/i18n';
import { env } from '@/lib/env';


import { configureApiSession, onUnauthorized } from './api';
import { deletePhoto } from './images';
import { startNetworkMonitoring } from './network';
import { configureNotificationHandler, notificationHref, registerForPush } from './notifications';
import { configureOutbox, processOutbox, startOutboxSync, useOutbox } from './offlineQueue';
import { queryClient, queryKeys } from './queryClient';

import type { AppNotification, NotificationType } from '@/types/domain';

let booted = false;

/** One-time, synchronous setup that must happen before the first render. */
export function bootstrapApp() {
  if (booted) return;
  booted = true;

  if (env.sentryDsn) {
    Sentry.init({
      dsn: env.sentryDsn,
      tracesSampleRate: 0.2,
      sendDefaultPii: false,
      environment: __DEV__ ? 'development' : 'production',
    });
  }

  configureApiSession(() => useAuthStore.getState().user?.id);

  onUnauthorized(() => {
    signOutEverywhere({ expired: true });
  });

  configureNotificationHandler();


// configure the outbox to send queued items when the user is signed in and online

  configureOutbox({
    getUserId: () => useAuthStore.getState().user?.id,
    senders: {
      donation: (item) => createDonation(item.payload as DonationPayload, item.userId),
      incident: (item) => createIncident(item.payload as IncidentPayload, item.userId),
      request: (item) => createAssistanceRequest(item.payload as RequestPayload, item.userId),
    },
    onSent: (item) => {
      if (item.kind === 'incident') {
        (item.payload as IncidentPayload).photos.forEach((p) => deletePhoto(p.uri));
        queryClient.invalidateQueries({ queryKey: queryKeys.myIncidents });
      } else if (item.kind === 'donation') {
        queryClient.invalidateQueries({ queryKey: queryKeys.myDonations });
        queryClient.invalidateQueries({ queryKey: queryKeys.impact });
        queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      } else {
        queryClient.invalidateQueries({ queryKey: queryKeys.myRequests });
      }
      toast.success(t('offline.synced', { count: 1 }), item.summary);
    },
  });
}

// ---------------------------------------------------------------------------------------

function openNotification(data: Record<string, unknown> | undefined) {
  if (!data) return;
  const role = useAuthStore.getState().user?.role;
  const href = notificationHref(
    {
      type: (data.type as NotificationType) ?? 'general',
      targetId: (data.targetId as string) ?? null,
    },
    role,
  );
  if (href) router.push(href);
}

/** Effects that depend on being mounted / signed in. Used once in the root layout. */
export function useAppLifecycle(navigationReady: boolean) {
  const userId = useAuthStore((s) => s.user?.id);
  const authed = useAuthStore((s) => s.status === 'authenticated');

  useEffect(() => {
    useAuthStore.getState().hydrate();
    return startNetworkMonitoring();
  }, []);

  // Push registration, outbox sync and foreground refresh while signed in.
  useEffect(() => {
    if (!authed || !userId) return;
    registerForPush();
    const stopSync = startOutboxSync(() => useAuthStore.getState().user?.id);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        processOutbox({ userId });
        queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      }
    });
    return () => {
      stopSync();
      sub.remove();
    };
  }, [authed, userId]);

  // Notification taps (warm and cold start) and foreground arrivals.
  useEffect(() => {
    if (!authed || !navigationReady) return;
    const last = Notifications.getLastNotificationResponse();
    if (last) {
      openNotification(last.notification.request.content.data);
      Notifications.clearLastNotificationResponse();
    }
    const tap = Notifications.addNotificationResponseReceivedListener((r) =>
      openNotification(r.notification.request.content.data),
    );
    const received = Notifications.addNotificationReceivedListener((n) => {
      const data = n.request.content.data as Partial<AppNotification> | undefined;
      const urgent = data?.type === 'disaster_alert';
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      if (urgent) queryClient.invalidateQueries({ queryKey: ['alerts'] });
      toast.show({
        kind: urgent ? 'alert' : 'info',
        title: n.request.content.title ?? t('common.notifications'),
        message: n.request.content.body ?? undefined,
        onPress: () => openNotification(n.request.content.data),
      });
    });
    return () => {
      tap.remove();
      received.remove();
    };
  }, [authed, navigationReady]);

  return { pendingOutbox: useOutbox((s) => s.items.length) };
}
