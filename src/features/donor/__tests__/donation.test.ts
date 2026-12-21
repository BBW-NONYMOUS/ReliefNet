import type { Need } from '@/types/domain';

import {
  acceptsSku,
  areaTarget,
  cashAmountOf,
  emptyDraft,
  needTarget,
  toPayload,
  useDonationDraft,
  validateStep1,
  validateStep2,
  type DonationDraft,
} from '../donation';

/** Campaign donations carry no need/area target. */
const NO_TARGET = { requestId: null, requestQuantity: null, barangayId: null, purokId: null };

const draft = (patch: Partial<DonationDraft> = {}): DonationDraft => ({ ...emptyDraft(), campaignId: 'c-1', ...patch });
const withItems = (items: Partial<DonationDraft['items']>) => ({ ...emptyDraft().items, ...items });

beforeEach(() => useDonationDraft.getState().reset());

describe('donation draft store', () => {
  it('begins a draft targeted at a campaign', () => {
    useDonationDraft.getState().begin('c-flood');
    expect(useDonationDraft.getState().draft.campaignId).toBe('c-flood');
  });

  it('keeps values when returning to the same campaign (Back keeps values)', () => {
    const s = useDonationDraft.getState();
    s.begin('c-flood');
    s.setQty('rice', 25);
    s.update({ deliveryMethod: 'pickup' });
    useDonationDraft.getState().begin('c-flood');
    const d = useDonationDraft.getState().draft;
    expect(d.items.rice).toBe(25);
    expect(d.deliveryMethod).toBe('pickup');
  });

  it('starts fresh for a different campaign', () => {
    const s = useDonationDraft.getState();
    s.begin('c-flood');
    s.setQty('rice', 25);
    useDonationDraft.getState().begin('c-fire');
    expect(useDonationDraft.getState().draft).toEqual({ ...emptyDraft(), campaignId: 'c-fire' });
  });

  it('never stores negative quantities', () => {
    useDonationDraft.getState().setQty('water', -4);
    expect(useDonationDraft.getState().draft.items.water).toBe(0);
  });

  it('resets', () => {
    useDonationDraft.getState().begin('c-flood');
    useDonationDraft.getState().reset();
    expect(useDonationDraft.getState().draft).toEqual(emptyDraft());
  });
});

describe('cash amount', () => {
  it('uses presets and the Other field', () => {
    expect(cashAmountOf({ cashPreset: 1000, cashOther: '' })).toBe(1000);
    expect(cashAmountOf({ cashPreset: 'other', cashOther: '1,250.50' })).toBe(1250.5);
    expect(cashAmountOf({ cashPreset: null, cashOther: '' })).toBe(0);
  });
});

describe('step validation (objectives 3.2–3.4)', () => {
  it('step 1 needs a campaign', () => {
    expect(validateStep1(draft({ campaignId: null })).campaignId).toBeDefined();
  });

  it('step 1 in goods mode needs at least one item', () => {
    expect(validateStep1(draft()).items).toBeDefined();
    expect(validateStep1(draft({ items: withItems({ rice: 5 }) }))).toEqual({});
  });

  it('step 1 requires a description for Other', () => {
    expect(validateStep1(draft({ items: withItems({ other: 2 }) })).otherItem).toBeDefined();
    expect(validateStep1(draft({ items: withItems({ other: 2 }), otherItem: 'Tarpaulin' }))).toEqual({});
  });

  it('step 1 in cash mode does not need goods', () => {
    expect(validateStep1(draft({ mode: 'cash' }))).toEqual({});
  });

  it('step 2: goods need a date and slot', () => {
    const d = draft({ items: withItems({ rice: 5 }) });
    expect(validateStep2(d).slotId).toBeDefined();
    expect(validateStep2({ ...d, date: '2026-10-17', slotId: '13-15' })).toEqual({});
  });

  it('step 2: cash mode needs an amount of at least ₱20 and a method', () => {
    expect(validateStep2(draft({ mode: 'cash' })).cashAmount).toBeDefined();
    expect(validateStep2(draft({ mode: 'cash', cashPreset: 'other', cashOther: '10' })).cashAmount).toBeDefined();
    expect(validateStep2(draft({ mode: 'cash', cashPreset: 500, paymentMethod: null })).paymentMethod).toBeDefined();
    expect(validateStep2(draft({ mode: 'cash', cashPreset: 500, paymentMethod: 'maya' }))).toEqual({});
  });

  it('goods + optional cash is valid', () => {
    const d = draft({ items: withItems({ rice: 25, canned: 48 }), date: '2026-10-16', slotId: '13-15', cashPreset: 1000 });
    expect(validateStep2(d)).toEqual({});
  });
});

describe('toPayload', () => {
  it('builds the POST /donations body for a goods pledge (cash is a separate donation)', () => {
    const d = draft({
      items: withItems({ rice: 25, canned: 48, other: 1 }),
      otherItem: 'Tarpaulin',
      deliveryMethod: 'dropoff',
      date: '2026-10-16',
      slotId: '13-15',
      cashPreset: 1000,
      paymentMethod: 'gcash',
    });
    expect(toPayload(d, 'ref-1', 'reliefnet://donation/paid')).toEqual({
      campaignId: 'c-1',
      ...NO_TARGET,
      items: [
        { sku: 'rice', qty: 25, label: undefined },
        { sku: 'canned', qty: 48, label: undefined },
        { sku: 'other', qty: 1, label: 'Tarpaulin' },
      ],
      cashAmount: null,
      paymentMethod: null,
      deliveryMethod: 'dropoff',
      scheduledAt: '2026-10-16T00:00:00+08:00',
      slotId: '13-15',
      clientRef: 'ref-1',
      returnUrl: 'reliefnet://donation/paid',
    });
  });

  it('builds the POST /donations body for a cash pledge', () => {
    const d = draft({ mode: 'cash', cashPreset: 'other', cashOther: '250.50', paymentMethod: 'maya' });
    expect(toPayload(d, 'ref-2', 'reliefnet://donation/paid')).toEqual({
      campaignId: 'c-1',
      ...NO_TARGET,
      items: [],
      cashAmount: 250.5,
      paymentMethod: 'maya',
      deliveryMethod: 'dropoff',
      scheduledAt: null,
      slotId: null,
      clientRef: 'ref-2',
      returnUrl: 'reliefnet://donation/paid',
    });
  });
});

const need = (patch: Partial<Need> = {}): Need => ({
  id: '41',
  code: 'R-41',
  householdCode: 'HH-0041',
  barangayId: 'b-1',
  barangayName: 'Kalawag',
  purokId: 'p-3',
  purokName: 'Purok 3',
  category: 'medical',
  typeLabel: 'Medicine',
  description: 'Medicine for a household of 4',
  quantity: 4,
  unit: 'person',
  pledgedQuantity: 1,
  receivedQuantity: 0,
  remainingQuantity: 3,
  urgency: 'urgent',
  verified: true,
  verifiedAt: '2026-10-16T02:00:00Z',
  createdAt: '2026-10-15T02:00:00Z',
  status: 'Ongoing',
  eligible: true,
  acceptedItems: ['hygiene_kits', 'other'],
  campaignId: null,
  ...patch,
});

describe('need targeting (barangay → purok → request)', () => {
  it('starts a draft for a need with the open quantity and no campaign', () => {
    useDonationDraft.getState().beginTarget(needTarget(need()));
    const d = useDonationDraft.getState().draft;
    expect(d.campaignId).toBeNull();
    expect(d.target).toMatchObject({ kind: 'need', requestId: '41', purokId: 'p-3', barangayId: 'b-1' });
    expect(d.requestQuantity).toBe(3);
  });

  it('keeps an in-progress draft for the same need but clamps it to what is still open', () => {
    const s = useDonationDraft.getState();
    s.beginTarget(needTarget(need()));
    s.setQty('hygiene_kits', 4);
    s.update({ requestQuantity: 3 });
    useDonationDraft.getState().beginTarget(needTarget(need({ remainingQuantity: 2 })));
    const d = useDonationDraft.getState().draft;
    expect(d.items.hygiene_kits).toBe(4);
    expect(d.requestQuantity).toBe(2);
  });

  it('starts fresh for a different need and drops a campaign', () => {
    const s = useDonationDraft.getState();
    s.begin('c-flood');
    s.beginTarget(needTarget(need({ id: '99', code: 'R-99' })));
    expect(useDonationDraft.getState().draft.campaignId).toBeNull();
    expect(useDonationDraft.getState().draft.target?.requestId).toBe('99');
  });

  it('needs no campaign when a target is set, but checks the covered quantity', () => {
    const base = { ...emptyDraft(), target: needTarget(need()), items: withItems({ hygiene_kits: 2 }) };
    expect(validateStep1({ ...base, requestQuantity: 2 })).toEqual({});
    expect(validateStep1({ ...base, requestQuantity: 0 }).requestQuantity).toBeDefined();
    expect(validateStep1({ ...base, requestQuantity: 4 }).requestQuantity).toBeDefined();
  });

  it('rejects goods that do not suit the need', () => {
    const d = { ...emptyDraft(), target: needTarget(need()), requestQuantity: 1, items: withItems({ rice: 5 }) };
    expect(validateStep1(d).items).toBeDefined();
    expect(acceptsSku(d.target, 'rice')).toBe(false);
    expect(acceptsSku(d.target, 'hygiene_kits')).toBe(true);
    expect(acceptsSku(null, 'rice')).toBe(true);
  });

  it('sends request, purok and barangay ids instead of a campaign', () => {
    const d: DonationDraft = {
      ...emptyDraft(),
      campaignId: 'stale-campaign',
      target: needTarget(need()),
      requestQuantity: 2,
      mode: 'cash',
      cashPreset: 500,
      paymentMethod: 'gcash',
    };
    expect(validateStep2(d)).toEqual({});
    expect(toPayload(d, 'ref-3')).toMatchObject({
      campaignId: null,
      requestId: '41',
      requestQuantity: 2,
      barangayId: 'b-1',
      purokId: 'p-3',
      cashAmount: 500,
    });
  });

  it('sends a purok-level donation without a request or quantity', () => {
    const d: DonationDraft = {
      ...emptyDraft(),
      target: areaTarget({ id: 'b-1', name: 'Kalawag' }, { id: 'p-3', name: 'Purok 3' }),
      mode: 'cash',
      cashPreset: 1000,
      paymentMethod: 'maya',
    };
    expect(validateStep2(d)).toEqual({});
    expect(toPayload(d, 'ref-4')).toMatchObject({
      campaignId: null,
      requestId: null,
      requestQuantity: null,
      barangayId: 'b-1',
      purokId: 'p-3',
    });
  });
});
