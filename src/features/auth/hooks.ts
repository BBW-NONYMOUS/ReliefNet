import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { queryClient, queryKeys, queryPersister } from '@/services/queryClient';


import { fetchLocations, logout, updateMe } from './api';
import { useAuthStore } from './store';

import type { Barangay } from '@/types/domain';

/** Barangays with puroks — cached for a week; changes rarely. */
export function useLocations() {
  return useQuery({
    queryKey: queryKeys.locations,
    queryFn: fetchLocations,
    staleTime: 7 * 24 * 3600 * 1000,
  });
}

/** Resolve the signed-in user's barangay and purok names. */
export function useUserPlace(): { barangay: Barangay | null; purokName: string } {
  const user = useAuthStore((s) => s.user);
  const { data } = useLocations();
  const barangay = data?.find((b) => b.id === user?.barangayId) ?? null;
  const purokName = barangay?.puroks.find((p) => p.id === user?.purokId)?.name ?? '';
  return { barangay, purokName };
}

export async function signOutEverywhere(opts?: { expired?: boolean }) {
  try {
    if (!opts?.expired) await logout();
  } catch {
    // Logging out must work offline; the server token expires on its own.
  }
  await useAuthStore.getState().signOut(opts);
  queryClient.clear();
  await queryPersister.removeClient();
  router.replace('/welcome');
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: updateMe,
    onSuccess: (user) => {
      setUser(user);
      qc.setQueryData(queryKeys.me, user);
    },
  });
}
