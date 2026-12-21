import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuthStore } from '@/features/auth/store';
import { t } from '@/i18n';
import { ApiError } from '@/services/api';
import { isOnline } from '@/services/network';
import { enqueue, isRetryableSyncError } from '@/services/offlineQueue';
import { openCheckout, pollDonationPayment } from '@/services/payments';
import { queryKeys } from '@/services/queryClient';

import { createCheckout, createDonation, fetchDonation, type DonationPayload } from './api';

import type { Donation } from '@/types/domain';

export type PaymentPhase =
  | { phase: 'idle' }
  | { phase: 'creating' }
  | { phase: 'queued' }
  | { phase: 'paying'; donation: Donation } // browser open / polling
  | { phase: 'failed'; donation: Donation }
  | { phase: 'cancelled'; donation: Donation }
  | { phase: 'timeout'; donation: Donation }
  | { phase: 'done'; donation: Donation }
  | { phase: 'error'; message: string };

/** After the user closes checkout without returning, check briefly before calling it cancelled. */
const DISMISS_GRACE_MS = 10_000;

/**
 * Donation submit + payment flow:
 *   POST /donations → (cash) open hosted PayMongo checkout → poll GET /donations/:id
 * The donation is only "paid" once the backend's signed webhook says so.
 * Retrying reuses the same pledge (POST /donations/:id/checkout), so a failed
 * or unavailable checkout never creates a duplicate donation.
 */
export function usePayment() {
  const qc = useQueryClient();
  const [state, setState] = useState<PaymentPhase>({ phase: 'idle' });
  const donationRef = useRef<Donation | null>(null);
  const [donation, setDonation] = useState<Donation | null>(null);
  const remember = useCallback((d: Donation) => {
    donationRef.current = d;
    setDonation(d);
  }, []);
  const cancelRef = useRef({ cancelled: false });

  // Re-arm on (re)mount: Fast Refresh and StrictMode run cleanup then the effect again,
  // and a flag left true would make every later poll stop at once and report a timeout.
  useEffect(() => {
    const signal = cancelRef.current;
    signal.cancelled = false;
    return () => {
      signal.cancelled = true;
    };
  }, []);

  const finish = useCallback(
    (next: PaymentPhase) => {
      qc.invalidateQueries({ queryKey: queryKeys.myDonations });
      qc.invalidateQueries({ queryKey: queryKeys.impact });
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      setState(next);
    },
    [qc],
  );

  const poll = useCallback(
    async (donation: Donation, timeoutMs?: number) => {
      const res = await pollDonationPayment(donation.id, {
        fetchDonation,
        timeoutMs,
        signal: cancelRef.current,
      });
      const latest = res.donation ?? donation;
      remember(latest);
      if (res.outcome === 'received') return finish({ phase: 'done', donation: latest });
      if (res.outcome === 'failed') return finish({ phase: 'failed', donation: latest });
      return finish({
        phase: timeoutMs === DISMISS_GRACE_MS ? 'cancelled' : 'timeout',
        donation: latest,
      });
    },
    [finish, remember],
  );

  const runCheckout = useCallback(
    async (donation: Donation, checkoutUrl: string) => {
      setState({ phase: 'paying', donation });
      const outcome = await openCheckout(checkoutUrl);
      // Cancelled or closed: check briefly (the webhook may still land), then call it cancelled.
      await poll(donation, outcome === 'returned' ? undefined : DISMISS_GRACE_MS);
    },
    [poll],
  );

  /** New checkout session for the same pledge. */
  const retry = useCallback(async () => {
    const donation = donationRef.current;
    if (!donation) return;
    try {
      setState({ phase: 'paying', donation });
      const { checkoutUrl } = await createCheckout(donation.id);
      await runCheckout(donation, checkoutUrl);
    } catch (e) {
      setState({
        phase: 'error',
        message: e instanceof ApiError ? e.message : t('common.errorBody'),
      });
    }
  }, [runCheckout]);

  /** Create the donation (once) and start payment if there's cash. */
  const submit = useCallback(
    async (payload: DonationPayload) => {
      const userId = useAuthStore.getState().user?.id;
      const saveGoods = () => {
        if (!userId) throw new ApiError('unauthorized', 'Sign in before saving a pledge.');
        enqueue('donation', payload, t('offline.goodsPledge'), userId);
        finish({ phase: 'queued' });
      };
      try {
        if (!userId) throw new ApiError('unauthorized', 'Sign in before submitting a donation.');
        if (!isOnline()) {
          if (payload.cashAmount) throw new ApiError('network', t('offline.paymentOnline'));
          saveGoods();
          return;
        }
        const existing = donationRef.current;
        if (existing) return retry();
        setState({ phase: 'creating' });
        const { donation, checkoutUrl, checkoutError } = await createDonation(payload, userId);
        remember(donation);
        if (checkoutUrl) return runCheckout(donation, checkoutUrl);
        // A cash pledge without a checkout is saved but unpaid: say so, keep the
        // pledge so Try again reuses it instead of creating a second donation.
        if (donation.paymentStatus !== 'none' && donation.paymentStatus !== 'paid') {
          finish({
            phase: 'error',
            message: checkoutError ?? t('donor.paymentFailedBody', { code: donation.code }),
          });
          return;
        }
        finish({ phase: 'done', donation });
      } catch (e) {
        if (!payload.cashAmount && isRetryableSyncError(e) && !donationRef.current) {
          saveGoods();
          return;
        }
        setState({
          phase: 'error',
          message: e instanceof ApiError ? e.message : t('common.errorBody'),
        });
      }
    },
    [finish, runCheckout, retry, remember],
  );

  /** Pay for an existing unpaid pledge (Tracking → Pay now). */
  const resume = useCallback(
    (donation: Donation) => {
      remember(donation);
      return retry();
    },
    [retry, remember],
  );

  const dismiss = useCallback(() => {
    const donation = donationRef.current;
    if (donation) setState({ phase: 'cancelled', donation });
    else setState({ phase: 'idle' });
  }, []);

  /** Back to idle after the caller has handled a final state. */
  const reset = useCallback(() => setState({ phase: 'idle' }), []);

  return { state, submit, retry, resume, dismiss, reset, donation };
}
