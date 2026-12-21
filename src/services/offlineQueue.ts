import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { ApiError, isNetworkError } from './api';
import { isOnline, subscribe as subscribeNetwork } from './network';
import { zustandStorage } from './storage';

/**
 * Outbox for submissions made without signal (incident reports and assistance
 * requests). Items persist in MMKV, retry with exponential backoff while
 * online, and are removed only after the server accepts them.
 */

export type OutboxKind = 'incident' | 'request' | 'donation';

export interface OutboxItem<P = unknown> {
  id: string;
  kind: OutboxKind;
  payload: P;
  /** Human summary for the "Waiting to send" row. */
  summary: string;
  userId: string;
  createdAt: number;
  attempts: number;
  nextAttemptAt: number;
  /** Set when the server rejected the item (4xx). It will not auto-retry. */
  failed?: string | null;
}

type Sender = (item: OutboxItem) => Promise<unknown>;

interface OutboxState {
  items: OutboxItem[];
  sending: boolean;
  add: (item: OutboxItem) => void;
  remove: (id: string) => void;
  update: (id: string, patch: Partial<OutboxItem>) => void;
  setSending: (v: boolean) => void;
}

export const useOutbox = create<OutboxState>()(
  persist(
    (set) => ({
      items: [],
      sending: false,
      add: (item) => set((s) => ({ items: [...s.items, item] })),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      update: (id, patch) =>
        set((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) })),
      setSending: (sending) => set({ sending }),
    }),
    {
      name: 'outbox',
      storage: createJSONStorage(() => zustandStorage),
      partialize: (s) => ({ items: s.items }),
    },
  ),
);

/** These failures can recover without editing the saved submission. */
export function isRetryableSyncError(error: unknown): boolean {
  if (isNetworkError(error)) return true;
  if (!(error instanceof ApiError)) return false;
  if (error.kind === 'rateLimited') return true;
  // `server` also covers unmapped 4xx (400, 409, 413…). Those are permanent: retrying
  // them forever would hide the rejection and block every item queued behind them.
  if (error.kind === 'server') {
    const { status } = error;
    return status === undefined || status >= 500 || status === 408;
  }
  return false;
}

/** 5s, 10s, 20s, 40s … capped at 5 minutes. */
export function backoffMs(attempts: number): number {
  return Math.min(5 * 60_000, 5_000 * 2 ** Math.max(0, attempts - 1));
}

let senders: Partial<Record<OutboxKind, Sender>> = {};
let onSent: (item: OutboxItem) => void = () => {};
let now = () => Date.now();
let getUserId: (() => string | undefined) | undefined;

export function configureOutbox(opts: {
  senders: Partial<Record<OutboxKind, Sender>>;
  onSent?: (item: OutboxItem) => void;
  clock?: () => number;
  getUserId?: () => string | undefined;
}) {
  senders = opts.senders;
  onSent = opts.onSent ?? (() => {});
  now = opts.clock ?? (() => Date.now());
  getUserId = opts.getUserId;
}

export function enqueue<P>(
  kind: OutboxKind,
  payload: P,
  summary: string,
  userId: string,
): OutboxItem<P> {
  if (!userId) throw new ApiError('unauthorized', 'Sign in before saving a submission.');
  const clientRef = (payload as { clientRef?: string } | null)?.clientRef;
  const existing =
    clientRef &&
    useOutbox
      .getState()
      .items.find(
        (item) =>
          item.kind === kind &&
          item.userId === userId &&
          (item.payload as { clientRef?: string } | null)?.clientRef === clientRef,
      );
  if (existing) return existing as OutboxItem<P>;
  const item: OutboxItem<P> = {
    id: `ob_${now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    kind,
    payload,
    summary,
    userId,
    createdAt: now(),
    attempts: 0,
    nextAttemptAt: now(),
    failed: null,
  };
  useOutbox.getState().add(item as OutboxItem);
  return item;
}

/**
 * Send every due item. `force` ignores backoff; `retryFailed` also resends items
 * the server rejected earlier (the "Retry now" button), since a rejection can be
 * fixed on the server side (e.g. a photo upload outage).
 * Returns how many items were delivered.
 */
export async function processOutbox({
  force = false,
  retryFailed = false,
  userId,
}: { force?: boolean; retryFailed?: boolean; userId?: string } = {}): Promise<number> {
  const store = useOutbox.getState();
  if (!userId || store.sending || !isOnline()) return 0;
  store.setSending(true);
  let delivered = 0;
  try {
    const due = useOutbox
      .getState()
      .items.filter(
        (i) =>
          i.userId === userId &&
          (retryFailed || !i.failed) &&
          (force || retryFailed || i.nextAttemptAt <= now()),
      );
    for (const item of due) {
      if (!isOnline() || (getUserId && getUserId() !== userId)) break;
      const send = senders[item.kind];
      if (!send) continue;
      try {
        await send(item);
        useOutbox.getState().remove(item.id);
        delivered++;
        try {
          onSent(item);
        } catch {
          // The server already accepted it; a UI/cache callback must never resend it.
        }
      } catch (e) {
        const attempts = item.attempts + 1;
        if (isRetryableSyncError(e)) {
          useOutbox
            .getState()
            .update(item.id, { attempts, nextAttemptAt: now() + backoffMs(attempts), failed: null });
          break; // still offline — stop hammering
        }
        const message = e instanceof ApiError ? e.message : 'Could not send';
        // Auth errors are recoverable after login; everything else needs the user.
        if (e instanceof ApiError && e.kind === 'unauthorized') {
          useOutbox
            .getState()
            .update(item.id, { attempts, nextAttemptAt: now() + backoffMs(attempts), failed: null });
          break;
        } else {
          useOutbox.getState().update(item.id, { attempts, failed: message });
        }
      }
    }
  } finally {
    useOutbox.getState().setSending(false);
  }
  return delivered;
}

/** Retry on reconnect and on a 15s tick while anything is waiting. */
export function startOutboxSync(getUserId: () => string | undefined): () => void {
  const run = () => {
    const userId = getUserId();
    if (userId && useOutbox.getState().items.some((i) => i.userId === userId && !i.failed))
      processOutbox({ userId });
  };
  const unsubNet = subscribeNetwork((online) => {
    if (!online) return;
    const userId = getUserId();
    if (userId) void processOutbox({ userId, force: true });
  });
  const timer = setInterval(run, 15_000);
  run();
  return () => {
    unsubNet();
    if (timer) clearInterval(timer);
  };
}
