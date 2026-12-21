import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';

import { useAuthStore } from '@/features/auth/store';
import { ApiError } from '@/services/api';
import { __setOnlineForTests } from '@/services/network';
import { useOutbox } from '@/services/offlineQueue';

import { createDonation, type DonationPayload } from '../api';
import { usePayment } from '../usePayment';

import type { PropsWithChildren } from 'react';

jest.mock('../api', () => ({
  createDonation: jest.fn(),
  createCheckout: jest.fn(),
  fetchDonation: jest.fn(),
}));
jest.mock('@/services/payments', () => ({
  openCheckout: jest.fn(),
  pollDonationPayment: jest.fn(),
}));

const payload: DonationPayload = {
  campaignId: '12',
  items: [{ sku: 'rice', qty: 5 }],
  cashAmount: null,
  paymentMethod: null,
  deliveryMethod: 'dropoff',
  scheduledAt: '2026-10-19T00:00:00+08:00',
  slotId: 'am',
  clientRef: 'offline-goods-1',
  returnUrl: 'reliefnet://donation/paid',
};
let client: QueryClient;
function Wrapper({ children }: PropsWithChildren) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  jest.clearAllMocks();
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  useOutbox.setState({ items: [], sending: false });
  useAuthStore.setState({
    status: 'authenticated',
    user: {
      id: 'donor-1',
      role: 'donor',
      fullName: 'Donor',
      mobile: '+639170001111',
      barangayId: '1',
      purokId: null,
      avatarUrl: null,
    },
  });
  __setOnlineForTests(false);
});
afterEach(() => {
  client.clear();
  __setOnlineForTests(true);
});

it('saves goods offline and reports queued instead of falsely confirming a donation', async () => {
  const { result } = await renderHook(() => usePayment(), { wrapper: Wrapper });
  await act(async () => {
    await result.current.submit(payload);
  });
  expect(result.current.state.phase).toBe('queued');
  expect(createDonation).not.toHaveBeenCalled();
  expect(useOutbox.getState().items[0]).toMatchObject({
    kind: 'donation',
    userId: 'donor-1',
    payload,
  });
});

it.each(['network', 'server', 'rateLimited'] as const)(
  'saves goods after a temporary %s failure during submission',
  async (kind) => {
    __setOnlineForTests(true);
    jest
      .mocked(createDonation)
      .mockRejectedValueOnce(new ApiError(kind, 'Temporarily unavailable'));
    const { result } = await renderHook(() => usePayment(), { wrapper: Wrapper });
    await act(async () => {
      await result.current.submit(payload);
    });
    expect(result.current.state.phase).toBe('queued');
    expect(useOutbox.getState().items[0]?.payload).toMatchObject({ clientRef: payload.clientRef });
  },
);

it('never queues or processes a cash payment offline', async () => {
  const { result } = await renderHook(() => usePayment(), { wrapper: Wrapper });
  await act(async () => {
    await result.current.submit({ ...payload, items: [], cashAmount: 500, paymentMethod: 'gcash' });
  });
  expect(result.current.state.phase).toBe('error');
  expect(createDonation).not.toHaveBeenCalled();
  expect(useOutbox.getState().items).toEqual([]);
});

it('does not queue the same pledge twice on repeated submits', async () => {
  const { result } = await renderHook(() => usePayment(), { wrapper: Wrapper });
  await act(async () => {
    await result.current.submit(payload);
    await result.current.submit(payload);
  });
  expect(useOutbox.getState().items).toHaveLength(1);
});
