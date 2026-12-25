import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';

import { ApiError } from './api';
import { queryCacheStorage } from './storage';

export const OFFLINE_CACHE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Keep data around for a week so Home, Requests and Tracking render offline.
      gcTime: OFFLINE_CACHE_MAX_AGE,
      retry: (count, error) => {
        if (
          error instanceof ApiError &&
          ['configuration', 'unauthorized', 'forbidden', 'notFound', 'validation'].includes(
            error.kind,
          )
        ) {
          return false;
        }
        return count < 2;
      },
      refetchOnReconnect: true,
    },
    mutations: {
      // Mutations go through the outbox when offline instead of pausing.
      networkMode: 'always',
    },
  },
});

export const queryPersister = createAsyncStoragePersister({
  storage: queryCacheStorage,
  key: 'query-cache',
  throttleTime: 2000,
});

/** Bump to drop persisted caches after a breaking API change. */
export const QUERY_CACHE_BUSTER = 'v1';

//queryClient.setQueryData(['query-cache-buster'], QUERY_CACHE_BUSTER);

export const queryKeys = {
  me: ['me'] as const,

  locations: ['locations'] as const,
  alerts: (purokId: string | null | undefined) => ['alerts', purokId] as const,
  myRequests: ['me', 'requests'] as const,
  myIncidents: ['me', 'incidents'] as const,
  incident: (id: string) => ['incidents', id] as const,
  request: (id: string) => ['requests', id] as const,
  campaigns: (params: { sort?: string; category?: string | null; purokId?: string | null }) =>
    ['campaigns', params] as const,
  campaign: (id: string) => ['campaigns', 'detail', id] as const,
  slots: ['donation-slots'] as const,
  donorBarangays: (search: string) => ['donor', 'barangays', search] as const,
  donorPuroks: (
    barangayId: string,
    filters: { category?: string | null; urgency?: string | null },
  ) => ['donor', 'barangays', barangayId, 'puroks', filters] as const,
  purokNeeds: (
    purokId: string,
    filters: { barangayId?: string | null; category?: string | null; status?: string | null },
  ) => ['donor', 'puroks', purokId, 'needs', filters] as const,
  need: (id: string) => ['donor', 'needs', id] as const,
  openRequests: (category?: string | null) =>
    ['assistance-requests', 'open', category ?? 'all'] as const,
  search: (q: string) => ['search', q] as const,
  myDonations: ['me', 'donations'] as const,
  donation: (id: string) => ['donations', id] as const,
  beneficiaries: (id: string) => ['donations', id, 'beneficiaries'] as const,
  impact: ['me', 'impact'] as const,
  notifications: ['me', 'notifications'] as const,
  preferences: ['me', 'preferences'] as const,
  route: (from: { lat: number; lng: number }, to: { lat: number; lng: number }, mode: string) =>
    ['route', from.lat, from.lng, to.lat, to.lng, mode] as const,
};
