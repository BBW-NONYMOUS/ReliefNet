import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';

import { queryKeys } from '@/services/queryClient';

import {
  cancelDonation,
  fetchBarangayPuroks,
  fetchBeneficiaries,
  fetchCampaign,
  fetchDonorBarangays,
  fetchNeed,
  fetchPurokNeeds,
  fetchCampaigns,
  fetchDonation,
  fetchImpact,
  fetchMyDonations,
  fetchOpenRequests,
  fetchSlots,
  search,
  type CampaignQuery,
  type NeedFilters,
} from './api';

export function useCampaigns(q: CampaignQuery) {
  return useQuery({ queryKey: queryKeys.campaigns(q), queryFn: () => fetchCampaigns(q) });
}

export function useCampaign(id: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.campaign(id ?? ''),
    queryFn: () => fetchCampaign(id!),
    enabled: Boolean(id),
  });
}

export function useSlots(enabled = true) {
  return useQuery({ queryKey: queryKeys.slots, queryFn: fetchSlots, enabled });
}

export function useDonorBarangays(search: string) {
  const q = useDebounced(search.trim(), 300);
  return useQuery({ queryKey: queryKeys.donorBarangays(q), queryFn: () => fetchDonorBarangays(q) });
}

/** All puroks of one barangay, a page at a time. */
export function useBarangayPuroks(barangayId: string, filters: NeedFilters) {
  return useInfiniteQuery({
    queryKey: queryKeys.donorPuroks(barangayId, filters),
    queryFn: ({ pageParam }) => fetchBarangayPuroks(barangayId, pageParam, filters),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.meta.currentPage < last.meta.lastPage ? last.meta.currentPage + 1 : undefined,
    enabled: Boolean(barangayId),
  });
}

export function usePurokNeeds(
  purokId: string,
  filters: NeedFilters & { barangayId?: string | null; status?: 'open' | 'pledged' | 'all' },
) {
  return useQuery({
    queryKey: queryKeys.purokNeeds(purokId, filters),
    queryFn: () => fetchPurokNeeds(purokId, filters),
    enabled: Boolean(purokId),
  });
}

export function useNeed(id: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.need(id ?? ''),
    queryFn: () => fetchNeed(id!),
    enabled: Boolean(id),
    // Remaining quantity changes as other donors pledge; always re-check.
    refetchOnMount: 'always',
  });
}

/** Withdraw a pledge; refreshes the donation, the lists and the need it reserved. */
export function useCancelDonation(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reason?: string) => cancelDonation(id, reason),
    onSuccess: (donation) => {
      qc.setQueryData(queryKeys.donation(id), donation);
      qc.invalidateQueries({ queryKey: queryKeys.myDonations });
      qc.invalidateQueries({ queryKey: ['donor'] });
    },
  });
}

export function useOpenRequests(category?: string | null) {
  return useQuery({
    queryKey: queryKeys.openRequests(category),
    queryFn: () => fetchOpenRequests(category),
  });
}

export function useImpact() {
  return useQuery({ queryKey: queryKeys.impact, queryFn: fetchImpact });
}

export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

/** Debounced (300ms) search across campaigns and open requests. */
export function useSearch(query: string) {
  const q = useDebounced(query.trim(), 300);
  return {
    debounced: q,
    ...useQuery({
      queryKey: queryKeys.search(q),
      queryFn: () => search(q),
      enabled: q.length >= 2,
    }),
  };
}

/** Tracking refetches on focus so distribution progress is current. */
export function useMyDonations() {
  const focused = useIsFocused();
  return useQuery({
    queryKey: queryKeys.myDonations,
    queryFn: fetchMyDonations,
    refetchOnMount: 'always',
    refetchInterval: focused ? 60_000 : false,
  });
}

export function useDonation(id: string) {
  const focused = useIsFocused();
  return useQuery({
    queryKey: queryKeys.donation(id),
    queryFn: () => fetchDonation(id),
    enabled: Boolean(id),
    refetchInterval: focused ? 30_000 : false,
  });
}

export function useBeneficiaries(id: string) {
  return useQuery({
    queryKey: queryKeys.beneficiaries(id),
    queryFn: () => fetchBeneficiaries(id),
    enabled: Boolean(id),
    refetchOnMount: 'always',
  });
}
