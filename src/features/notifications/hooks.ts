import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { dialog } from '@/components/ui/dialogStore';
import { useAuthStore } from '@/features/auth/store';
import { t } from '@/i18n';
import { ApiError, api, pathId } from '@/services/api';
import { setBadgeCount, setSoundAlertsEnabled } from '@/services/notifications';
import { queryKeys } from '@/services/queryClient';

import type { AppNotification, Preferences } from '@/types/domain';

type Wrapped<T> = { data: T };

export async function fetchNotifications(): Promise<AppNotification[]> {
  const { data } = await api.get<Wrapped<AppNotification[]>>('/me/notifications');
  return data.data;
}

export function useNotifications() {
  const authed = useAuthStore((s) => s.status === 'authenticated');
  return useQuery({
    queryKey: queryKeys.notifications,
    queryFn: fetchNotifications,
    enabled: authed,
    refetchInterval: authed ? 30_000 : false,
  });
}

/** Unread count for the bell dot and the app-icon badge. */
export function useUnreadCount(): number {
  const { data } = useNotifications();
  const unread = data?.filter((n) => !n.readAt).length ?? 0;
  useEffect(() => {
    setBadgeCount(unread);
  }, [unread]);
  return unread;
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids?: string[]) => {
      await api.post('/me/notifications/read', ids ? { ids } : {});
    },
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: queryKeys.notifications });
      const prev = qc.getQueryData<AppNotification[]>(queryKeys.notifications);
      const now = new Date().toISOString();
      qc.setQueryData<AppNotification[]>(queryKeys.notifications, (list) =>
        list?.map((n) => (!ids || ids.includes(n.id) ? { ...n, readAt: n.readAt ?? now } : n)),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(queryKeys.notifications, ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.notifications }),
  });
}

export function useDismissNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/me/notifications/${pathId(id)}`);
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: queryKeys.notifications });
      const prev = qc.getQueryData<AppNotification[]>(queryKeys.notifications);
      qc.setQueryData<AppNotification[]>(queryKeys.notifications, (list) =>
        list?.filter((n) => n.id !== id),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(queryKeys.notifications, ctx.prev),
  });
}

export function usePreferences() {
  const authed = useAuthStore((s) => s.status === 'authenticated');
  const query = useQuery({
    queryKey: queryKeys.preferences,
    queryFn: async () => (await api.get<Wrapped<Preferences>>('/me/preferences')).data.data,
    enabled: authed,
  });
  useEffect(() => {
    if (query.data) setSoundAlertsEnabled(query.data.soundAlerts);
  }, [query.data]);
  return query;
}

export function useUpdatePreferences() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<Preferences>) =>
      (await api.patch<Wrapped<Preferences>>('/me/preferences', patch)).data.data,
    onMutate: async (patch) => {
      const prev = qc.getQueryData<Preferences>(queryKeys.preferences);
      qc.setQueryData<Preferences>(queryKeys.preferences, (p) => (p ? { ...p, ...patch } : p));
      if (patch.soundAlerts !== undefined) setSoundAlertsEnabled(patch.soundAlerts);
      return { prev };
    },
    onError: (error, _v, ctx) => {
      dialog.error(
        t('common.errorTitle'),
        error instanceof ApiError ? error.message : t('common.errorBody'),
      );
      if (ctx?.prev) {
        qc.setQueryData(queryKeys.preferences, ctx.prev);
        setSoundAlertsEnabled(ctx.prev.soundAlerts);
      }
    },
    onSuccess: (p) => qc.setQueryData(queryKeys.preferences, p),
  });
}
