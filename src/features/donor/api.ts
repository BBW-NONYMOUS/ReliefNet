import { ApiError, api, pathId, type OwnedRequestConfig } from '@/services/api';
import { paymentReturnUrl } from '@/services/payments';

import type {
  Beneficiary,
  Campaign,
  DeliveryMethod,
  Donation,
  DonationItem,
  DonorBarangay,
  Impact,
  Need,
  OpenRequest,
  PaymentMethod,
  PurokNeeds,
  PurokPage,
  SearchResults,
  Slot,
} from '@/types/domain';

type Wrapped<T> = { data: T };

export interface CampaignQuery {
  sort?: 'urgency';
  category?: string | null;
  purokId?: string | null;
}

export async function fetchCampaigns(q: CampaignQuery): Promise<Campaign[]> {
  const { data } = await api.get<Wrapped<Campaign[]>>('/campaigns', {
    params: { sort: q.sort, category: q.category ?? undefined, purokId: q.purokId ?? undefined },
  });
  return data.data;
}

export async function fetchCampaign(id: string): Promise<Campaign> {
  const { data } = await api.get<Wrapped<Campaign>>(`/campaigns/${pathId(id)}`);
  return data.data;
}

/** Barangay hall receiving windows; the same for every target. */
export async function fetchSlots(): Promise<Slot[]> {
  const { data } = await api.get<Wrapped<Slot[]>>('/donation-slots');
  return data.data;
}

// ---------------------------------------------------------------- browsing

export interface NeedFilters {
  category?: string | null;
  urgency?: string | null;
}

export async function fetchDonorBarangays(search = ''): Promise<DonorBarangay[]> {
  const { data } = await api.get<Wrapped<DonorBarangay[]>>('/donor/barangays', {
    params: { search: search || undefined },
  });
  return data.data;
}

export async function fetchBarangayPuroks(
  barangayId: string,
  page: number,
  filters: NeedFilters = {},
): Promise<PurokPage> {
  const { data } = await api.get<PurokPage>(`/donor/barangays/${pathId(barangayId)}/puroks`, {
    params: {
      page,
      perPage: 20,
      category: filters.category ?? undefined,
      urgency: filters.urgency ?? undefined,
    },
  });
  if (!Array.isArray(data?.data) || !data.meta)
    throw new ApiError('server', 'The server sent an unexpected purok list.');
  // Never show a purok from another barangay, even if a response is mixed up.
  return { ...data, data: data.data.filter((p) => p.barangayId === barangayId) };
}

export async function fetchPurokNeeds(
  purokId: string,
  filters: NeedFilters & { barangayId?: string | null; status?: 'open' | 'pledged' | 'all' } = {},
): Promise<PurokNeeds> {
  const { data } = await api.get<PurokNeeds>(`/donor/puroks/${pathId(purokId)}/needs`, {
    params: {
      barangayId: filters.barangayId ?? undefined,
      category: filters.category ?? undefined,
      urgency: filters.urgency ?? undefined,
      status: filters.status ?? undefined,
    },
  });
  if (!Array.isArray(data?.data))
    throw new ApiError('server', 'The server sent an unexpected need list.');
  return { ...data, data: data.data.filter((n) => n.purokId === purokId) };
}

export async function fetchNeed(id: string): Promise<Need> {
  const { data } = await api.get<Wrapped<Need>>(`/donor/needs/${pathId(id)}`);
  return data.data;
}

export async function cancelDonation(id: string, reason?: string): Promise<Donation> {
  const { data } = await api.post<Wrapped<Donation>>(`/donations/${pathId(id)}/cancel`, {
    reason: reason || undefined,
  });
  return data.data;
}

export async function fetchOpenRequests(category?: string | null): Promise<OpenRequest[]> {
  const { data } = await api.get<Wrapped<OpenRequest[]>>('/assistance-requests', {
    params: { open: 1, category: category ?? undefined },
  });
  return data.data;
}

export async function search(q: string): Promise<SearchResults> {
  const { data } = await api.get<Wrapped<SearchResults>>('/search', { params: { q } });
  return data.data;
}

export async function fetchImpact(): Promise<Impact> {
  const { data } = await api.get<Wrapped<Impact>>('/me/impact');
  return data.data;
}

/**
 * Where a donation goes. The server checks that request ∈ purok ∈ barangay
 * and that the request still has `requestQuantity` open.
 */
export interface DonationPayload {
  campaignId?: string | null;
  requestId?: string | null;
  requestQuantity?: number | null;
  barangayId?: string | null;
  purokId?: string | null;
  items: DonationItem[];
  cashAmount: number | null;
  paymentMethod: PaymentMethod | null;
  deliveryMethod: DeliveryMethod;
  scheduledAt: string | null;
  slotId: string | null;
  clientRef: string;
  /** Deep link PayMongo returns to; see paymentReturnUrl(). */
  returnUrl: string;
}

export interface CreateDonationResponse {
  donation: Donation;
  /** Hosted checkout (PayMongo) when cashAmount > 0; null for goods pledges. */
  checkoutUrl: string | null;
  /** Set when a cash pledge was saved but no checkout could be opened. */
  checkoutError: string | null;
}

export async function createDonation(
  p: DonationPayload,
  ownerId?: string,
): Promise<CreateDonationResponse> {
  const { data } = await api.post<Wrapped<CreateDonationResponse>>('/donations', p, {
    _ownerId: ownerId,
  } as OwnedRequestConfig);
  if (!data?.data?.donation?.id)
    throw new ApiError('server', 'The server did not confirm the saved pledge. Please try again.');
  return data.data;
}

export async function fetchMyDonations(): Promise<Donation[]> {
  const { data } = await api.get<Wrapped<Donation[]>>('/me/donations');
  return data.data;
}

export async function fetchDonation(id: string): Promise<Donation> {
  const { data } = await api.get<Wrapped<Donation>>(`/donations/${pathId(id)}`);
  return data.data;
}

export async function fetchBeneficiaries(id: string): Promise<Beneficiary[]> {
  const { data } = await api.get<Wrapped<Beneficiary[]>>(`/donations/${pathId(id)}/beneficiaries`);
  return data.data;
}

/** Retry payment for an existing pledge (backend issues a fresh checkout session). */
export async function createCheckout(id: string): Promise<{ checkoutUrl: string }> {
  const { data } = await api.post<Wrapped<{ checkoutUrl: string }>>(`/donations/${pathId(id)}/checkout`, {
    returnUrl: paymentReturnUrl(),
  });
  return data.data;
}
