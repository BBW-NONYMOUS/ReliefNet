import { donationTimeline } from '@/features/shared/labels';
import { api } from '@/services/api';

import { fetchBarangayPuroks, fetchPurokNeeds } from '../api';
import { areaBadge } from '../give';

jest.mock('@/services/api', () => {
  const actual = jest.requireActual('@/services/api');
  return { ...actual, api: { get: jest.fn(), post: jest.fn() } };
});

const meta = {
  currentPage: 1,
  lastPage: 1,
  perPage: 20,
  total: 2,
  barangay: { id: 'b-1', name: 'Kalawag', municipality: 'Isulan', address: '' },
};
const purok = (id: string, barangayId: string) => ({
  id,
  name: `Purok ${id}`,
  barangayId,
  barangayName: barangayId,
  activeNeeds: 0,
  openNeeds: 0,
  categories: [],
  topUrgency: null,
  status: 'no_active_needs',
  needs: [],
});

beforeEach(() => jest.mocked(api.get).mockReset());

describe('donor browsing never mixes locations', () => {
  it('requests one barangay and drops any purok from another barangay', async () => {
    jest.mocked(api.get).mockResolvedValue({
      data: { data: [purok('1', 'b-1'), purok('9', 'b-2')], meta },
    });

    const page = await fetchBarangayPuroks('b-1', 2, { category: 'medical' });

    expect(api.get).toHaveBeenCalledWith('/donor/barangays/b-1/puroks', {
      params: { page: 2, perPage: 20, category: 'medical', urgency: undefined },
    });
    expect(page.data.map((p) => p.id)).toEqual(['1']);
  });

  it('sends the barangay with a purok request and keeps only that purok’s needs', async () => {
    jest.mocked(api.get).mockResolvedValue({
      data: {
        data: [
          { id: '41', purokId: 'p-3' },
          { id: '42', purokId: 'p-4' },
        ],
        meta: { purok: { id: 'p-3', name: 'Purok 3', barangayId: 'b-1', barangayName: 'Kalawag' } },
      },
    });

    const res = await fetchPurokNeeds('p-3', { barangayId: 'b-1', status: 'open' });

    expect(api.get).toHaveBeenCalledWith('/donor/puroks/p-3/needs', {
      params: { barangayId: 'b-1', category: undefined, urgency: undefined, status: 'open' },
    });
    expect(res.data.map((n) => n.id)).toEqual(['41']);
  });

  it('fails loudly on an unexpected response instead of showing an empty list', async () => {
    jest.mocked(api.get).mockResolvedValue({ data: { message: 'oops' } });
    await expect(fetchBarangayPuroks('b-1', 1)).rejects.toMatchObject({ kind: 'server' });
  });
});

describe('status wording', () => {
  it('labels areas by what the backend recorded', () => {
    expect(areaBadge('needs_help', 'life_threatening').status).toBe('Urgent');
    expect(areaBadge('needs_help', 'normal').status).toBe('Pending');
    expect(areaBadge('fully_pledged', null).status).toBe('Verified');
    expect(areaBadge('no_active_needs', null).status).toBe('Waiting');
  });

  it('ends a donation timeline at the cancellation, with no later steps', () => {
    const steps = donationTimeline({
      status: 'Cancelled',
      packsDistributed: 0,
      packsTotal: 0,
      timeline: [
        { step: 'pledged', at: '2026-10-16T01:00:00Z', by: 'Ana' },
        { step: 'cancelled', at: '2026-10-16T02:00:00Z', by: 'Ana', note: 'Changed plans' },
      ],
    });
    expect(steps.map((s) => s.key)).toEqual(['pledged', 'cancelled']);
    expect(steps[1]).toMatchObject({ state: 'rejected', label: 'Pledge cancelled' });
    expect(steps[1]!.detail).toContain('Changed plans');
  });
});
