import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { t } from '@/i18n';
import { zustandStorage } from '@/services/storage';

import type { DonationPayload } from './api';
import type {
  DeliveryMethod,
  Need,
  NeedUnit,
  PaymentMethod,
  RequestCategory,
} from '@/types/domain';

export const GOODS = ['rice', 'canned', 'water', 'hygiene_kits', 'blankets', 'other'] as const;
export type GoodsSku = (typeof GOODS)[number];

export const CASH_PRESETS = [500, 1000, 2500] as const;
export const MIN_CASH = 20;

export type DonationMode = 'goods' | 'cash';

/**
 * What the donor chose in Give: one verified need, or a whole purok /
 * barangay. Copied from the server's need so the summary can be shown
 * offline; the server re-validates everything on submit.
 */
export interface DonationTarget {
  kind: 'need' | 'area';
  barangayId: string;
  barangayName: string;
  purokId: string | null;
  purokName: string | null;
  requestId: string | null;
  requestCode: string | null;
  requestCategory: RequestCategory | null;
  description: string | null;
  unit: NeedUnit | null;
  /** Open quantity when the target was chosen. */
  remaining: number | null;
  acceptedItems: string[] | null;
}

export function needTarget(n: Need): DonationTarget {
  return {
    kind: 'need',
    barangayId: n.barangayId,
    barangayName: n.barangayName,
    purokId: n.purokId,
    purokName: n.purokName,
    requestId: n.id,
    requestCode: n.code,
    requestCategory: n.category,
    description: n.description,
    unit: n.unit,
    remaining: n.remainingQuantity,
    acceptedItems: n.acceptedItems,
  };
}

export function areaTarget(
  barangay: { id: string; name: string },
  purok?: { id: string; name: string } | null,
): DonationTarget {
  return {
    kind: 'area',
    barangayId: barangay.id,
    barangayName: barangay.name,
    purokId: purok?.id ?? null,
    purokName: purok?.name ?? null,
    requestId: null,
    requestCode: null,
    requestCategory: null,
    description: null,
    unit: null,
    remaining: null,
    acceptedItems: null,
  };
}

/** Whether a goods SKU suits the target (any SKU suits an area or campaign). */
export function acceptsSku(target: DonationTarget | null, sku: string): boolean {
  return !target?.acceptedItems || target.acceptedItems.includes(sku);
}

export interface DonationDraft {
  clientRef?: string;
  campaignId: string | null;
  target: DonationTarget | null;
  /** Units of the target need this donation covers. */
  requestQuantity: number;
  mode: DonationMode;
  items: Record<GoodsSku, number>;
  otherItem: string;
  deliveryMethod: DeliveryMethod;
  date: string | null; // YYYY-MM-DD (Manila)
  slotId: string | null;
  slotLabel: string | null;
  cashPreset: number | 'other' | null;
  cashOther: string;
  paymentMethod: PaymentMethod | null;
}

export const emptyDraft = (): DonationDraft => ({
  campaignId: null,
  target: null,
  requestQuantity: 1,
  mode: 'goods',
  items: { rice: 0, canned: 0, water: 0, hygiene_kits: 0, blankets: 0, other: 0 },
  otherItem: '',
  deliveryMethod: 'dropoff',
  date: null,
  slotId: null,
  slotLabel: null,
  cashPreset: null,
  cashOther: '',
  paymentMethod: 'gcash',
});

/** Cash amount in pesos from the preset/other fields (0 when none). */
export function cashAmountOf(d: Pick<DonationDraft, 'cashPreset' | 'cashOther'>): number {
  if (d.cashPreset === 'other') {
    const n = Number(d.cashOther.replace(/[^\d.]/g, ''));
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
  }
  return d.cashPreset ?? 0;
}

export function itemsOf(d: Pick<DonationDraft, 'mode' | 'items' | 'otherItem'>) {
  if (d.mode === 'cash') return [];
  return GOODS.filter((sku) => d.items[sku] > 0).map((sku) => ({
    sku,
    qty: d.items[sku],
    label: sku === 'other' ? d.otherItem.trim() : undefined,
  }));
}

/**
 * A donation is either relief goods or cash — the barangay records them as
 * separate donations. Goods need a drop-off/pick-up slot; cash needs a
 * payment method.
 */
export const donationSchema = z
  .object({
    campaignId: z.string(),
    hasTarget: z.boolean(),
    mode: z.enum(['goods', 'cash']),
    items: z.array(
      z.object({ sku: z.string(), qty: z.number().int().positive(), label: z.string().optional() }),
    ),
    cashAmount: z.number().min(0),
    paymentMethod: z.enum(['gcash', 'maya', 'bank_qrph']).nullable(),
    deliveryMethod: z.enum(['dropoff', 'pickup', 'courier']),
    date: z.string().nullable(),
    slotId: z.string().nullable(),
  })
  .superRefine((v, ctx) => {
    if (!v.campaignId && !v.hasTarget) {
      ctx.addIssue({ code: 'custom', path: ['campaignId'], message: t('validation.campaign') });
    }
    if (v.items.length === 0 && v.cashAmount <= 0) {
      ctx.addIssue({ code: 'custom', path: ['items'], message: t('validation.donationEmpty') });
    }
    if (v.items.some((i) => i.sku === 'other' && !i.label)) {
      ctx.addIssue({ code: 'custom', path: ['otherItem'], message: t('validation.otherItem') });
    }
    if (v.items.length > 0 && (!v.date || !v.slotId)) {
      ctx.addIssue({ code: 'custom', path: ['slotId'], message: t('validation.slot') });
    }
    if (v.cashAmount > 0 && v.cashAmount < MIN_CASH) {
      ctx.addIssue({ code: 'custom', path: ['cashAmount'], message: t('validation.cashMin') });
    }
    if (v.cashAmount > 0 && !v.paymentMethod) {
      ctx.addIssue({
        code: 'custom',
        path: ['paymentMethod'],
        message: t('validation.paymentMethod'),
      });
    }
  });

export type DonationErrors = Partial<
  Record<
    | 'campaignId'
    | 'items'
    | 'otherItem'
    | 'slotId'
    | 'cashAmount'
    | 'paymentMethod'
    | 'requestQuantity',
    string
  >
>;

function collect(result: ReturnType<typeof donationSchema.safeParse>): DonationErrors {
  if (result.success) return {};
  const errors: DonationErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof DonationErrors;
    errors[key] ??= issue.message;
  }
  return errors;
}

function toCandidate(d: DonationDraft) {
  return {
    campaignId: d.campaignId ?? '',
    hasTarget: Boolean(d.target),
    mode: d.mode,
    items: itemsOf(d),
    cashAmount: d.mode === 'cash' ? cashAmountOf(d) : 0,
    paymentMethod: d.mode === 'cash' ? d.paymentMethod : null,
    deliveryMethod: d.deliveryMethod,
    date: d.date,
    slotId: d.slotId,
  };
}

/** Target checks shared by both steps: a need's quantity and suitable goods. */
function targetErrors(d: DonationDraft): DonationErrors {
  const errors: DonationErrors = {};
  const target = d.target;
  if (!target || target.kind !== 'need') return errors;
  const max = target.remaining ?? 0;
  if (!Number.isInteger(d.requestQuantity) || d.requestQuantity < 1) {
    errors.requestQuantity = t('give.coverMin');
  } else if (d.requestQuantity > max) {
    errors.requestQuantity = t('give.coverMax', { count: max });
  }
  if (d.mode === 'goods' && itemsOf(d).some((i) => !acceptsSku(target, i.sku))) {
    errors.items = t('give.itemsUnsuitable');
  }
  return errors;
}

/** Step 1: what and where. Goods mode needs ≥1 item; schedule/payment come later. */
export function validateStep1(d: DonationDraft): DonationErrors {
  const errors: DonationErrors = {};
  if (!d.campaignId && !d.target) errors.campaignId = t('validation.campaign');
  if (d.mode === 'goods') {
    const items = itemsOf(d);
    if (items.length === 0) errors.items = t('validation.donationEmpty');
    if (d.items.other > 0 && !d.otherItem.trim()) errors.otherItem = t('validation.otherItem');
  }
  return { ...errors, ...targetErrors(d) };
}

/** Step 2 (and submit): the full schema. Cash mode requires an amount. */
export function validateStep2(d: DonationDraft): DonationErrors {
  const errors = { ...collect(donationSchema.safeParse(toCandidate(d))), ...targetErrors(d) };
  if (d.mode === 'cash' && cashAmountOf(d) <= 0) errors.cashAmount ??= t('validation.cashMin');
  return errors;
}

export function toPayload(d: DonationDraft, clientRef: string, returnUrl = ''): DonationPayload {
  const items = itemsOf(d);
  const cash = d.mode === 'cash' ? cashAmountOf(d) : 0;
  const target = d.target;
  return {
    // A need or area target replaces the campaign; the server derives the rest.
    campaignId: target ? null : (d.campaignId ?? null),
    requestId: target?.requestId ?? null,
    requestQuantity: target?.kind === 'need' ? d.requestQuantity : null,
    barangayId: target?.barangayId ?? null,
    purokId: target?.purokId ?? null,
    items,
    cashAmount: cash > 0 ? cash : null,
    paymentMethod: cash > 0 ? d.paymentMethod : null,
    deliveryMethod: d.deliveryMethod,
    scheduledAt: items.length && d.date ? `${d.date}T00:00:00+08:00` : null,
    slotId: items.length ? d.slotId : null,
    clientRef,
    returnUrl,
  };
}

interface DonationDraftStore {
  draft: DonationDraft;
  /** Start fresh, optionally pre-targeted at a campaign. Keeps an in-progress draft for the same campaign. */
  begin: (campaignId?: string | null) => void;
  /** Start a donation for a verified need or a barangay/purok (Give flow). */
  beginTarget: (target: DonationTarget) => void;
  update: (patch: Partial<DonationDraft>) => void;
  setQty: (sku: GoodsSku, qty: number) => void;
  reset: () => void;
}

export const useDonationDraft = create<DonationDraftStore>()(
  persist(
    (set, get) => ({
      draft: emptyDraft(),
      begin: (campaignId) => {
        const current = get().draft;
        if (campaignId && current.campaignId === campaignId) return;
        if (!campaignId && current.campaignId) return;
        set({ draft: { ...emptyDraft(), campaignId: campaignId ?? null } });
      },
      beginTarget: (target) => {
        const current = get().draft.target;
        const same =
          current?.kind === target.kind &&
          current.requestId === target.requestId &&
          current.barangayId === target.barangayId &&
          current.purokId === target.purokId;
        if (same) {
          // Keep the in-progress draft but refresh the open quantity.
          set((s) => ({
            draft: {
              ...s.draft,
              target,
              requestQuantity: Math.max(
                1,
                Math.min(s.draft.requestQuantity, target.remaining ?? 1),
              ),
            },
          }));
          return;
        }
        set({
          draft: {
            ...emptyDraft(),
            target,
            requestQuantity: target.kind === 'need' ? Math.max(1, target.remaining ?? 1) : 1,
          },
        });
      },
      update: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),
      setQty: (sku, qty) =>
        set((s) => ({
          draft: { ...s.draft, items: { ...s.draft.items, [sku]: Math.max(0, qty) } },
        })),
      reset: () => set({ draft: emptyDraft() }),
    }),
    { name: 'drafts.donation', storage: createJSONStorage(() => zustandStorage) },
  ),
);
