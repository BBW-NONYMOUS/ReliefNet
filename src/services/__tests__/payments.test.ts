import type { Donation } from '@/types/domain';

import { pollDonationPayment } from '../payments';

const base: Donation = {
  id: 'don-1',
  code: 'D-1',
  donorId: 'u-maria',
  campaignId: 'c-1',
  campaignTitle: 'Flood relief',
  items: [],
  cashAmount: 1000,
  paymentMethod: 'gcash',
  paymentStatus: 'pending',
  deliveryMethod: 'dropoff',
  scheduledAt: null,
  status: 'Pledged',
  createdAt: '2026-10-16T00:00:00Z',
  packsTotal: 2,
  packsDistributed: 0,
  timeline: [],
  beneficiaries: [],
};

/** Fake clock: sleep advances time instantly. */
function fakeTime() {
  let t = 0;
  return { now: () => t, sleep: async (ms: number) => void (t += ms) };
}

describe('pollDonationPayment', () => {
  it('resolves received once the webhook marks the payment paid', async () => {
    const time = fakeTime();
    const fetchDonation = jest
      .fn()
      .mockResolvedValueOnce(base)
      .mockResolvedValueOnce(base)
      .mockResolvedValueOnce({ ...base, paymentStatus: 'paid', status: 'Received' });

    const res = await pollDonationPayment('don-1', { fetchDonation, ...time, intervalMs: 3000 });
    expect(res.outcome).toBe('received');
    expect(fetchDonation).toHaveBeenCalledTimes(3);
  });

  it('reports failure as soon as the provider declines', async () => {
    const time = fakeTime();
    const fetchDonation = jest.fn().mockResolvedValueOnce(base).mockResolvedValueOnce({ ...base, paymentStatus: 'failed' });
    const res = await pollDonationPayment('don-1', { fetchDonation, ...time });
    expect(res.outcome).toBe('failed');
  });

  it('times out after 2 minutes and returns the last known donation', async () => {
    const time = fakeTime();
    const fetchDonation = jest.fn().mockResolvedValue(base);
    const res = await pollDonationPayment('don-1', { fetchDonation, ...time, intervalMs: 3000 });
    expect(res.outcome).toBe('timeout');
    expect(res.donation).toEqual(base);
    expect(time.now()).toBeGreaterThanOrEqual(120_000);
    expect(fetchDonation).toHaveBeenCalledTimes(40);
  });

  it('keeps polling through transient network errors', async () => {
    const time = fakeTime();
    const fetchDonation = jest
      .fn()
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce({ ...base, paymentStatus: 'paid', status: 'Received' });
    const res = await pollDonationPayment('don-1', { fetchDonation, ...time });
    expect(res.outcome).toBe('received');
  });

  it('does not treat goods distribution as proof of the cash payment', async () => {
    const time = fakeTime();
    const fetchDonation = jest.fn().mockResolvedValue({ ...base, status: 'Distributing', paymentStatus: 'pending' });
    const res = await pollDonationPayment('don-1', { fetchDonation, ...time, timeoutMs: 9000, intervalMs: 3000 });
    expect(res.outcome).toBe('timeout');
  });

  it('stops when cancelled', async () => {
    const time = fakeTime();
    const signal = { cancelled: true };
    const fetchDonation = jest.fn();
    const res = await pollDonationPayment('don-1', { fetchDonation, ...time, signal });
    expect(res.outcome).toBe('timeout');
    expect(fetchDonation).not.toHaveBeenCalled();
  });
});
