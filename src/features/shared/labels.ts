import type { IconName } from '@/components/ui';
import { t } from '@/i18n';
import { manilaHour } from '@/lib/format';
import { DONATION_STEPS, REQUEST_STEPS, buildTimeline } from '@/lib/timeline';
import type {
  AssistanceRequest,
  Donation,
  IncidentType,
  PaymentMethod,
  RequestCategory,
  Urgency,
} from '@/types/domain';

export const incidentIcon: Record<IncidentType, IconName> = {
  flood: 'flood',
  fire: 'fire',
  typhoon: 'typhoon',
  landslide: 'landslide',
  earthquake: 'earthquake',
  road_blockage: 'roadBlock',
  other: 'alert',
};

export const categoryIcon: Record<RequestCategory, IconName> = {
  food_water: 'food',
  medical: 'medical',
  rescue: 'rescue',
  shelter: 'shelter',
  other: 'info',
};

export const incidentTypeLabel = (type: IncidentType) => t(`incidentType.${type}`);
export const categoryLabel = (c: RequestCategory) => t(`category.${c}`);
export const categoryShort = (c: RequestCategory) => t(`category.${c}Short`);
export const categoryHint = (c: RequestCategory) => t(`category.${c}Hint`);
export const urgencyLabel = (u: Urgency) => t(`urgency.${u}`);
export const membersLabel = (n: number) => t(n === 1 ? 'common.member' : 'common.members', { count: n });

export const paymentLabel = (m: PaymentMethod | null | undefined) =>
  m === 'maya' ? t('donor.maya') : m === 'bank_qrph' ? t('donor.bank') : t('donor.gcash');

/** Tagalog greeting by Manila time of day. */
export function greeting(firstName: string, now = new Date()): string {
  const h = manilaHour(now);
  if (h < 12) return t('greeting.morning', { name: firstName });
  if (h < 18) return t('greeting.afternoon', { name: firstName });
  return t('greeting.evening', { name: firstName });
}

/** "Good afternoon," eyebrow above the user's name (Manila time of day). */
export function partOfDayGreeting(now = new Date()): string {
  const h = manilaHour(now);
  if (h < 12) return t('greeting.goodMorning');
  if (h < 18) return t('greeting.goodAfternoon');
  return t('greeting.goodEvening');
}

export const firstName = (fullName: string | undefined) => fullName?.split(/\s+/)[0] ?? '';

export function requestTimeline(r: Pick<AssistanceRequest, 'timeline'>) {
  return buildTimeline(REQUEST_STEPS, r.timeline, (k) => t(`steps.request.${k}` as 'steps.request.submitted'));
}

export function donationTimeline(d: Pick<Donation, 'timeline' | 'packsDistributed' | 'packsTotal' | 'status'>) {
  return buildTimeline(DONATION_STEPS, d.timeline, (k) => t(`steps.donation.${k}` as 'steps.donation.pledged'), {
    detailFor: (e) =>
      e.step === 'distributing' && d.status === 'Distributing'
        ? `${t('donor.packsDistributed', { done: d.packsDistributed, total: d.packsTotal })}${e.by ? ` · ${e.by}` : ''}`
        : null,
  });
}

/** Status shown on a donation badge: pending payment reads "Waiting", not "Pledged"; a refund always shows. */
export function donationBadge(d: Pick<Donation, 'status' | 'paymentStatus'>): { status: string; label?: string } {
  if (d.paymentStatus === 'refunded') return { status: 'Cancelled', label: t('donor.refunded') };
  if (d.paymentStatus === 'pending' && d.status === 'Pledged') return { status: 'Waiting', label: t('donor.awaitingPayment') };
  return { status: d.status };
}
