import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import type { Donation } from '@/types/domain';

/**
 * Digital payments are initiated by the RELIEFNET backend (PayMongo for GCash,
 * Maya and QR Ph). The app never holds provider keys: it opens the checkout
 * URL the backend returns, waits for the donation/paid return link, then
 * polls the donation until the signed webhook has marked it paid.
 */

/**
 * Deep link the backend appends `?donationId=…&status=paid|cancelled` to as the
 * PayMongo success/cancel URL. Sent with every checkout request so the link
 * matches this build (reliefnet:// in a dev/production build, exp:// in Expo Go).
 */
export function paymentReturnUrl(): string {
  return Linking.createURL('donation/paid');
}

/**
 * `returned`: PayMongo sent the donor back via the success URL (`status=paid`).
 * `cancelled`: sent back via the cancel URL (`status=cancelled`).
 * `dismissed`: the browser was closed without a redirect.
 */
export type CheckoutOutcome = 'returned' | 'cancelled' | 'dismissed';

/** Open hosted checkout in an auth session; resolves when the browser closes. */
export async function openCheckout(checkoutUrl: string): Promise<CheckoutOutcome> {
  const result = await WebBrowser.openAuthSessionAsync(checkoutUrl, paymentReturnUrl(), {
    showInRecents: true,
  });
  if (result.type !== 'success') return 'dismissed';
  // Success and cancel both redirect to the return URL; only the status tells them apart.
  return returnStatus(result.url) === 'cancelled' ? 'cancelled' : 'returned';
}

/** `status` query value of a return link (reliefnet:// or exp://), or null. */
function returnStatus(url: string): string | null {
  const match = /[?&]status=([^&#]*)/.exec(url);
  return match ? decodeURIComponent(match[1]!) : null;
}

export type PollOutcome =
  | { outcome: 'received'; donation: Donation }
  | { outcome: 'failed'; donation: Donation }
  | { outcome: 'timeout'; donation: Donation | null };

export interface PollOptions {
  fetchDonation: (id: string) => Promise<Donation>;
  timeoutMs?: number;
  intervalMs?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  signal?: { cancelled: boolean };
}

/**
 * Poll GET /donations/:id until the signed PayMongo webhook has marked the
 * donation paid, the provider reports failure/refund, or `timeoutMs` (2 minutes) passes.
 * Goods distribution status cannot confirm the cash portion of a donation.
 * Transient network errors during polling are retried, not fatal.
 */
export async function pollDonationPayment(id: string, opts: PollOptions): Promise<PollOutcome> {
  const {
    fetchDonation,
    timeoutMs = 120_000,
    intervalMs = 3_000,
    now = Date.now,
    sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
    signal,
  } = opts;
  const deadline = now() + timeoutMs;
  let last: Donation | null = null;

  while (now() < deadline) {
    if (signal?.cancelled) break;
    try {
      last = await fetchDonation(id);
      if (last.paymentStatus === 'failed' || last.paymentStatus === 'refunded') {
        return { outcome: 'failed', donation: last };
      }
      if (last.paymentStatus === 'paid') {
        return { outcome: 'received', donation: last };
      }
    } catch {
      // keep polling through brief signal drops
    }
    await sleep(intervalMs);
  }
  return { outcome: 'timeout', donation: last };
}
