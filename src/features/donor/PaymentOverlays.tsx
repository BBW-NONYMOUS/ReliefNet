import { router } from 'expo-router';

import { FeedbackDialog } from '@/components/ui/FeedbackDialog';
import { useT } from '@/i18n';

import type { usePayment } from './usePayment';

/** Payment feedback uses the same dialogs as the rest of the app. */
export function PaymentOverlays({
  payment,
  onClose = () => router.replace('/donor/tracking'),
}: {
  payment: ReturnType<typeof usePayment>;
  onClose?: () => void;
}) {
  const { t } = useT();
  const { state } = payment;
  if (state.phase === 'paying')
    return (
      <FeedbackDialog
        visible
        kind="loading"
        title={t('donor.paying')}
        message={t('donor.payingBody')}
        onClose={() => {}}
        testID="payment-progress"
      />
    );
  if (
    state.phase !== 'failed' &&
    state.phase !== 'cancelled' &&
    state.phase !== 'timeout' &&
    state.phase !== 'error'
  )
    return null;

  const timeout = state.phase === 'timeout';
  const review = state.phase === 'error' && !payment.donation;
  const close = () => {
    payment.reset();
    if (!review) onClose();
  };
  const message =
    state.phase === 'error'
      ? state.message
      : state.phase === 'timeout'
        ? t('donor.paymentTimeoutBody', { code: state.donation.code })
        : state.phase === 'cancelled'
          ? t('donor.paymentCancelled')
          : t('donor.paymentFailedBody', { code: state.donation.code });
  return (
    <FeedbackDialog
      key={state.phase}
      visible
      closeOnAction={false}
      kind={timeout || state.phase === 'cancelled' ? 'warning' : 'error'}
      title={
        timeout
          ? t('donor.paymentTimeout')
          : state.phase === 'error'
            ? t('common.errorTitle')
            : t('donor.paymentFailed')
      }
      message={message}
      onClose={close}
      testID="payment-feedback"
      primary={{
        label: timeout
          ? t('donor.goTracking')
          : review
            ? t('dialogs.reviewDetails')
            : t('donor.tryAgain'),
        icon: timeout ? 'truck' : review ? 'pen' : 'refresh',
        onPress: timeout || review ? close : payment.retry,
      }}
      secondary={!timeout && !review ? { label: t('donor.goTracking'), onPress: close } : undefined}
    />
  );
}
