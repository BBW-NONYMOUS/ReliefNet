import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import { env } from '@/lib/env';

/**
 * One source of truth for connectivity. NetInfo drives TanStack Query's
 * onlineManager (queries pause offline and resume on reconnect), the offline
 * banner and the outbox sync.
 */

let online = true;
const listeners = new Set<(online: boolean) => void>();

function compute(state: NetInfoState): boolean {
  // isInternetReachable is null while unknown; treat unknown as online.
  return Boolean(state.isConnected) && state.isInternetReachable !== false;
}

function set(next: boolean) {
  if (next === online) return;
  online = next;
  listeners.forEach((l) => l(next));
}

let started = false;


export function startNetworkMonitoring(): () => void {
  if (started) return () => {};
  started = true;
  // Reach the actual service: a Wi-Fi association alone doesn't mean sync works.
  if (env.apiUrl)
    NetInfo.configure({
      reachabilityUrl: `${env.apiUrl}/api/v1/health`,
      reachabilityMethod: 'GET',
      reachabilityTest: async (response) => {
        if (response.status !== 200) return false;
        try {
          const body = await response.json();
          return (
            body?.data?.service === 'reliefnet' &&
            body.data.status === 'ok' &&
            body.data.database === 'connected'
          );
        } catch {
          return false;
        }
      },
      useNativeReachability: false,
      reachabilityShortTimeout: 5_000,
      reachabilityLongTimeout: 30_000,
      reachabilityRequestTimeout: 5_000,
    });
  onlineManager.setOnline(online);
  onlineManager.setEventListener((setOnline) => subscribe((isOnline) => setOnline(isOnline)));
  const unsub = NetInfo.addEventListener((s) => set(compute(s)));
  NetInfo.fetch()
    .then((s) => set(compute(s)))
    .catch(() => set(false));
  return () => {
    unsub();
    started = false;
  };
}

export function isOnline(): boolean {
  return online;
}

export function subscribe(listener: (online: boolean) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useIsOnline(): boolean {
  return useSyncExternalStore(subscribe, isOnline, () => true);
}

/** Test hook. */
export function __setOnlineForTests(next: boolean) {
  set(next);
}
