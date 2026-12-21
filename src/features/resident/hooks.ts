import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import { t } from '@/i18n';
import { ApiError } from '@/services/api';
import { isOnline } from '@/services/network';
import { enqueue, isRetryableSyncError } from '@/services/offlineQueue';
import { queryKeys } from '@/services/queryClient';

import {
  cancelRequest,
  createAssistanceRequest,
  createIncident,
  fetchAlerts,
  fetchIncident,
  fetchMyIncidents,
  fetchMyRequests,
  fetchRequest,
  markSafe,
  updateRequest,
  type IncidentPayload,
  type RequestPayload,
} from './api';
import { useResidentDrafts } from './drafts';
import { useUser } from '../auth/store';

import type { AssistanceRequest, RequestUpdate } from '@/types/domain';

export function useAlerts() {
  const user = useUser();
  const purokId = user?.purokId ?? '';
  return useQuery({
    queryKey: queryKeys.alerts(purokId),
    queryFn: () => fetchAlerts(purokId),
    enabled: Boolean(purokId),
    refetchInterval: 60_000,
  });
}

export function useMarkSafe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: markSafe,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts'] }),
  });
}

/**
 * My requests: refetch on focus and every 60s while the screen is visible,
 * so the timeline reflects the Purok President's updates without a pull.
 */
export function useMyRequests() {
  const focused = useIsFocused();
  return useQuery({
    queryKey: queryKeys.myRequests,
    queryFn: fetchMyRequests,
    refetchInterval: focused ? 60_000 : false,
    refetchOnMount: 'always',
  });
}

export function useMyIncidents() {
  const focused = useIsFocused();
  return useQuery({
    queryKey: queryKeys.myIncidents,
    queryFn: fetchMyIncidents,
    refetchInterval: focused ? 60_000 : false,
    refetchOnMount: 'always',
  });
}

export function useIncident(id: string) {
  return useQuery({
    queryKey: queryKeys.incident(id),
    queryFn: () => fetchIncident(id),
    enabled: Boolean(id),
  });
}

export function useRequest(id: string) {
  const focused = useIsFocused();
  return useQuery({
    queryKey: queryKeys.request(id),
    queryFn: () => fetchRequest(id),
    enabled: Boolean(id),
    refetchInterval: focused ? 30_000 : false,
  });
}

/** Edit / answer and cancel need the server: both are refused offline rather than queued. */
export function useRequestActions(id: string) {
  const qc = useQueryClient();
  const settle = (saved: AssistanceRequest) => {
    qc.setQueryData(queryKeys.request(id), saved);
    qc.invalidateQueries({ queryKey: queryKeys.myRequests });
  };
  const guard = () => {
    if (!isOnline()) throw new ApiError('network', t('requestEdit.offline'));
  };
  return {
    update: useMutation({
      mutationFn: (changes: RequestUpdate) => {
        guard();
        return updateRequest(id, changes);
      },
      onSuccess: settle,
    }),
    cancel: useMutation({
      mutationFn: () => {
        guard();
        return cancelRequest(id);
      },
      onSuccess: settle,
    }),
  };
}

export type SubmitOutcome = 'sent' | 'queued';

/**
 * Submit or, on a network failure, save to the outbox. Resolves with which
 * happened so the screen can show the right confirmation.
 */
function useOfflineCapable<P>(
  kind: 'incident' | 'request',
  send: (p: P, ownerId?: string) => Promise<unknown>,
  summary: (p: P) => string,
  invalidate: readonly unknown[],
  /** Runs once the submission is sent or queued, even if the screen was left meanwhile. */
  clearDraft: () => void,
) {
  const qc = useQueryClient();
  const user = useUser();
  return useMutation<SubmitOutcome, unknown, P>({
    mutationFn: async (payload) => {
      if (!user?.id) throw new ApiError('unauthorized', 'Sign in before saving a submission.');
      if (!isOnline()) {
        enqueue(kind, payload, summary(payload), user?.id ?? '');
        return 'queued';
      }
      try {
        await send(payload, user.id);
        return 'sent';
      } catch (e) {
        if (isRetryableSyncError(e)) {
          enqueue(kind, payload, summary(payload), user?.id ?? '');
          return 'queued';
        }
        throw e;
      }
    },
    onSuccess: () => {
      // Hook-level, not per-call: React Query skips mutate()'s own callbacks after
      // unmount, which would leave an already-sent draft to be submitted again.
      clearDraft();
      return qc.invalidateQueries({ queryKey: invalidate });
    },
  });
}

export function useSubmitIncident() {
  return useOfflineCapable<IncidentPayload>(
    'incident',
    createIncident,
    (p) =>
      t('resident.queuedReport', {
        type: t(`incidentType.${p.type}` as 'incidentType.flood'),
        location: p.locationLabel,
      }),
    queryKeys.myIncidents,
    () => useResidentDrafts.getState().clearReport(),
  );
}

export function useSubmitRequest() {
  return useOfflineCapable<RequestPayload>(
    'request',
    createAssistanceRequest,
    (p) =>
      t('resident.queuedRequest', {
        category: t(`category.${p.category}Short` as 'category.food_waterShort'),
        urgency: t(`urgency.${p.urgency}` as 'urgency.normal'),
      }),
    queryKeys.myRequests,
    () => useResidentDrafts.getState().clearRequest(),
  );
}
