import { ApiError } from '../api';
import { __setOnlineForTests } from '../network';
import {
  backoffMs,
  configureOutbox,
  enqueue,
  processOutbox,
  startOutboxSync,
  useOutbox,
} from '../offlineQueue';
import { zustandStorage } from '../storage';

let now = 1_000_000;
const clock = () => now;

beforeEach(() => {
  now = 1_000_000;
  useOutbox.setState({ items: [], sending: false });
  __setOnlineForTests(true);
});

describe('offline outbox', () => {
  it('enqueues items with a summary and owner', () => {
    configureOutbox({ senders: {}, clock });
    const item = enqueue('incident', { type: 'flood' }, 'Flood report · Creekside', 'u-juan');
    expect(useOutbox.getState().items).toEqual([
      expect.objectContaining({
        id: item.id,
        kind: 'incident',
        summary: 'Flood report · Creekside',
        userId: 'u-juan',
        attempts: 0,
      }),
    ]);
  });

  it('removes an item after the server accepts it', async () => {
    const send = jest.fn().mockResolvedValue({ id: 'inc-1' });
    const onSent = jest.fn();
    configureOutbox({ senders: { incident: send }, onSent, clock });
    enqueue('incident', { type: 'flood' }, 'Flood', 'u-juan');

    await expect(processOutbox({ userId: 'u-juan' })).resolves.toBe(1);
    expect(send).toHaveBeenCalledTimes(1);
    expect(onSent).toHaveBeenCalledWith(expect.objectContaining({ kind: 'incident' }));
    expect(useOutbox.getState().items).toHaveLength(0);
  });

  it('keeps the item and backs off exponentially on network errors', async () => {
    const send = jest.fn().mockRejectedValue(new ApiError('network', 'offline'));
    configureOutbox({ senders: { request: send }, clock });
    enqueue('request', { category: 'food_water' }, 'Food request', 'u-juan');

    await processOutbox({ userId: 'u-juan' });
    let item = useOutbox.getState().items[0]!;
    expect(item.attempts).toBe(1);
    expect(item.nextAttemptAt).toBe(now + backoffMs(1));

    // Not due yet: nothing is sent.
    await processOutbox({ userId: 'u-juan' });
    expect(send).toHaveBeenCalledTimes(1);

    // Once due, it retries and doubles the delay.
    now += backoffMs(1);
    await processOutbox({ userId: 'u-juan' });
    item = useOutbox.getState().items[0]!;
    expect(send).toHaveBeenCalledTimes(2);
    expect(item.attempts).toBe(2);
    expect(item.nextAttemptAt).toBe(now + backoffMs(2));
  });

  it('retries now when forced, ignoring backoff, and succeeds', async () => {
    const send = jest
      .fn()
      .mockRejectedValueOnce(new ApiError('network', 'offline'))
      .mockResolvedValueOnce({});
    configureOutbox({ senders: { request: send }, clock });
    enqueue('request', {}, 'Request', 'u-juan');

    await processOutbox({ userId: 'u-juan' });
    expect(useOutbox.getState().items).toHaveLength(1);
    await expect(processOutbox({ force: true, userId: 'u-juan' })).resolves.toBe(1);
    expect(useOutbox.getState().items).toHaveLength(0);
  });

  it('marks server rejections as failed instead of retrying forever', async () => {
    const send = jest
      .fn()
      .mockRejectedValue(new ApiError('validation', 'Describe what happened.', 422));
    configureOutbox({ senders: { incident: send }, clock });
    enqueue('incident', {}, 'Report', 'u-juan');

    await processOutbox({ userId: 'u-juan' });
    expect(useOutbox.getState().items[0]?.failed).toBe('Describe what happened.');
    now += 60 * 60_000;
    await processOutbox({ userId: 'u-juan' });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('resends a rejected item only when the user asks to retry failed items', async () => {
    const send = jest
      .fn()
      .mockRejectedValueOnce(new ApiError('validation', 'The photos.0 failed to upload.', 422))
      .mockResolvedValueOnce({ id: 'inc-1' });
    configureOutbox({ senders: { incident: send }, clock });
    enqueue('incident', {}, 'Report', 'u-juan');

    await processOutbox({ userId: 'u-juan' });
    expect(useOutbox.getState().items[0]?.failed).toBe('The photos.0 failed to upload.');

    // Automatic and reconnect syncs leave it alone…
    await expect(processOutbox({ force: true, userId: 'u-juan' })).resolves.toBe(0);
    expect(send).toHaveBeenCalledTimes(1);

    // …but "Retry now" resends it once the server problem is fixed.
    await expect(
      processOutbox({ force: true, retryFailed: true, userId: 'u-juan' }),
    ).resolves.toBe(1);
    expect(useOutbox.getState().items).toHaveLength(0);
  });

  it('does nothing while offline', async () => {
    const send = jest.fn();
    configureOutbox({ senders: { incident: send }, clock });
    enqueue('incident', {}, 'Report', 'u-juan');
    __setOnlineForTests(false);

    await expect(processOutbox({ force: true, userId: 'u-juan' })).resolves.toBe(0);
    expect(send).not.toHaveBeenCalled();
  });

  it('only sends the signed-in user’s items', async () => {
    const send = jest.fn().mockResolvedValue({});
    configureOutbox({ senders: { request: send }, clock });
    enqueue('request', {}, 'Mine', 'u-juan');
    enqueue('request', {}, 'Someone else', 'u-ana');

    await processOutbox({ userId: 'u-juan' });
    expect(send).toHaveBeenCalledTimes(1);
    expect(useOutbox.getState().items.map((i) => i.summary)).toEqual(['Someone else']);
  });

  it('caps backoff at five minutes', () => {
    expect(backoffMs(1)).toBe(5_000);
    expect(backoffMs(3)).toBe(20_000);
    expect(backoffMs(20)).toBe(300_000);
  });
});

describe('sync recovery and isolation', () => {
  it.each(['server', 'rateLimited'] as const)('retries temporary %s failures', async (kind) => {
    const send = jest
      .fn()
      .mockRejectedValueOnce(new ApiError(kind, 'Try later'))
      .mockResolvedValue({});
    configureOutbox({ senders: { request: send }, clock });
    enqueue('request', { clientRef: 'same-reference' }, 'Saved offline', 'u-juan');
    await processOutbox({ userId: 'u-juan' });
    expect(useOutbox.getState().items[0]).toMatchObject({ attempts: 1, failed: null });
    now += backoffMs(1);
    expect(await processOutbox({ userId: 'u-juan' })).toBe(1);
    expect(send.mock.calls[0][0].payload.clientRef).toBe(send.mock.calls[1][0].payload.clientRef);
  });

  it.each([500, 503, 408])('retries a %s response', async (status) => {
    const send = jest.fn().mockRejectedValue(new ApiError('server', 'Try later', status));
    configureOutbox({ senders: { request: send }, clock });
    enqueue('request', {}, 'Saved offline', 'u-juan');
    await processOutbox({ userId: 'u-juan' });
    expect(useOutbox.getState().items[0]).toMatchObject({ attempts: 1, failed: null });
  });

  it.each([400, 409, 413])(
    'marks a permanent %s rejection failed and keeps sending the items behind it',
    async (status) => {
      const send = jest
        .fn()
        .mockRejectedValueOnce(new ApiError('server', 'Photo too large', status))
        .mockResolvedValue({});
      configureOutbox({ senders: { incident: send }, clock });
      enqueue('incident', {}, 'Rejected', 'u-juan');
      enqueue('incident', {}, 'Next', 'u-juan');

      expect(await processOutbox({ userId: 'u-juan' })).toBe(1);
      expect(useOutbox.getState().items).toEqual([
        expect.objectContaining({ summary: 'Rejected', failed: 'Photo too large' }),
      ]);
    },
  );

  it('does not send anything without a signed-in owner', async () => {
    const send = jest.fn();
    configureOutbox({ senders: { request: send }, clock });
    enqueue('request', {}, 'Saved', 'u-juan');
    expect(await processOutbox()).toBe(0);
    expect(send).not.toHaveBeenCalled();
    expect(() => enqueue('request', {}, 'Saved', '')).toThrow(ApiError);
  });

  it('stops a batch when the signed-in account changes', async () => {
    let user = 'u-juan';
    const send = jest.fn(async () => {
      user = 'u-ana';
    });
    configureOutbox({ senders: { request: send }, clock, getUserId: () => user });
    enqueue('request', {}, 'First', 'u-juan');
    enqueue('request', {}, 'Second', 'u-juan');
    expect(await processOutbox({ userId: 'u-juan' })).toBe(1);
    expect(send).toHaveBeenCalledTimes(1);
    expect(useOutbox.getState().items[0]?.summary).toBe('Second');
  });

  it('never resends accepted data if a completion callback throws', async () => {
    configureOutbox({
      senders: { request: jest.fn().mockResolvedValue({}) },
      clock,
      onSent: () => {
        throw new Error('UI unmounted');
      },
    });
    enqueue('request', {}, 'Saved', 'u-juan');
    expect(await processOutbox({ userId: 'u-juan' })).toBe(1);
    expect(useOutbox.getState().items).toEqual([]);
  });

  it('syncs immediately on reconnect even during a previous backoff', async () => {
    jest.useFakeTimers();
    const send = jest
      .fn()
      .mockRejectedValueOnce(new ApiError('network', 'Lost Wi-Fi'))
      .mockResolvedValue({});
    configureOutbox({ senders: { request: send }, clock });
    enqueue('request', {}, 'Saved', 'u-juan');
    await processOutbox({ userId: 'u-juan' });
    __setOnlineForTests(false);
    const stop = startOutboxSync(() => 'u-juan');
    try {
      __setOnlineForTests(true);
      await Promise.resolve();
      await Promise.resolve();
      expect(send).toHaveBeenCalledTimes(2);
      expect(useOutbox.getState().items).toHaveLength(0);
    } finally {
      stop();
      jest.useRealTimers();
    }
  });

  it('persists the outbox across store hydration (app restart)', async () => {
    configureOutbox({ senders: {}, clock });
    const item = enqueue('request', { clientRef: 'restart-proof' }, 'Saved', 'u-juan');
    useOutbox.setState({ items: [], sending: false });
    zustandStorage.setItem('outbox', JSON.stringify({ state: { items: [item] }, version: 0 }));
    await useOutbox.persist.rehydrate();
    expect(useOutbox.getState().items[0]?.payload).toEqual({ clientRef: 'restart-proof' });
  });
});
