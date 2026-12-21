/**
 * Shared domain types. Keep aligned with the RELIEFNET Laravel backend
 * (/api/v1, see disasterRelief/docs/api-contract.md). Field names are
 * camelCase on the wire; ids are strings.
 */

export type Role = 'resident' | 'donor';

export interface User {
  id: string;
  role: Role;
  fullName: string;
  mobile: string;
  email?: string;
  barangayId: string;
  purokId: string | null;
  avatarUrl: string | null;
  address?: string;
  householdMembers?: number;
  vulnerableMembers?: number;
  /** Donors only. */
  donorType?: 'individual' | 'organization' | null;
  organizationName?: string | null;
  verified?: boolean;
}

export interface Purok {
  id: string;
  name: string;
}

export interface EvacuationCenter {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  capacity: number;
}

export interface Barangay {
  id: string;
  name: string;
  municipality: string;
  hallAddress: string;
  hallHours: string | null;
  hotline: string | null;
  puroks: Purok[];
  evacuationCenters: EvacuationCenter[];
}

export interface GeoPoint {
  lat: number;
  lng: number;
  label: string;
}

export const INCIDENT_TYPES = [
  'flood',
  'fire',
  'typhoon',
  'landslide',
  'earthquake',
  'road_blockage',
  'other',
] as const;
export type IncidentType = (typeof INCIDENT_TYPES)[number];

/** Reported → Pending; verified/confirmed → Verified; then Resolved, Rejected or Merged into another incident. */
export type IncidentStatus = 'Pending' | 'Verified' | 'Resolved' | 'Rejected' | 'Merged';

export interface Photo {
  url: string;
  blurhash?: string | null;
  width?: number;
  height?: number;
}

export interface Incident {
  id: string;
  code: string;
  type: IncidentType;
  title: string;
  description: string;
  photos: Photo[];
  location: GeoPoint;
  purokId: string;
  householdsAffected: number;
  status: IncidentStatus;
  reportedBy: string;
  createdAt: string;
  verifiedBy?: string | null;
}

export const REQUEST_CATEGORIES = ['food_water', 'medical', 'rescue', 'shelter'] as const;
/** The app files the four categories; `other` only arrives on requests recorded by the barangay. */
export type RequestCategory = (typeof REQUEST_CATEGORIES)[number] | 'other';

export const URGENCIES = ['normal', 'urgent', 'life_threatening'] as const;
export type Urgency = (typeof URGENCIES)[number];

export type RequestStatus =
  'Pending' | 'NeedsInfo' | 'Verified' | 'Ongoing' | 'Completed' | 'Rejected' | 'Cancelled';

export interface TimelineEntry {
  step: string;
  at: string | null;
  by?: string | null;
  note?: string | null;
}

export interface AssistanceRequest {
  id: string;
  code: string;
  incidentId?: string | null;
  category: RequestCategory;
  urgency: Urgency;
  householdMembers: number;
  vulnerableMembers: number;
  details: string;
  status: RequestStatus;
  createdAt: string;
  purokId: string;
  purokPresidentMobile?: string | null;
  rejectionReason?: string | null;
  /** The barangay's question while the request waits for the resident (status NeedsInfo). */
  infoRequest?: string | null;
  canEdit?: boolean;
  canCancel?: boolean;
  timeline: TimelineEntry[];
}

/** Fields a resident may change while a request is Pending or NeedsInfo. */
export interface RequestUpdate {
  category?: RequestCategory;
  urgency?: Urgency;
  householdMembers?: number;
  vulnerableMembers?: number;
  details?: string;
}

/** What donors see: no name, no address (privacy, RA 10173). */
export interface OpenRequest {
  id: string;
  code: string;
  householdCode: string;
  purokName: string;
  barangayName: string;
  category: RequestCategory;
  urgency: Urgency;
  householdMembers: number;
  vulnerableMembers: number;
  vulnerableNote?: string | null;
  status: RequestStatus;
  campaignId: string | null;
}

export type DonationStatus =
  'Pledged' | 'Received' | 'Sorted' | 'Distributing' | 'Completed' | 'Cancelled';
export type PaymentMethod = 'gcash' | 'maya' | 'bank_qrph';
export type DeliveryMethod = 'dropoff' | 'pickup' | 'courier';
export type PaymentStatus = 'none' | 'pending' | 'paid' | 'failed' | 'refunded';

export interface DonationItem {
  sku: string;
  qty: number;
  label?: string;
}

export interface Beneficiary {
  householdCode: string;
  purokName: string;
  members: number;
  deliveredAt: string | null;
  signed: boolean;
}

export interface Donation {
  id: string;
  code: string;
  donorId: string;
  campaignId: string;
  /** What the donor chose to support: a need, a campaign or a barangay/purok. */
  campaignTitle: string;
  barangayId?: string | null;
  barangayName?: string | null;
  purokId?: string | null;
  purokName?: string | null;
  requestId?: string | null;
  requestCode?: string | null;
  requestCategory?: RequestCategory | null;
  /** How many of the request's units this pledge covers. */
  requestQuantity?: number | null;
  requestUnit?: NeedUnit | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  canCancel?: boolean;
  items: DonationItem[];
  cashAmount?: number | null;
  paymentMethod?: PaymentMethod | null;
  paymentStatus: PaymentStatus;
  /** E-receipt, issued only after the payment gateway confirms the payment. */
  receiptNumber?: string | null;
  paidAt?: string | null;
  deliveryMethod: DeliveryMethod;
  scheduledAt: string | null;
  /** Set when the barangay confirms (or moves) the delivery / pick-up. */
  scheduleConfirmedAt?: string | null;
  scheduleNote?: string | null;
  status: DonationStatus;
  createdAt: string;
  packsTotal: number;
  packsDistributed: number;
  timeline: TimelineEntry[];
  beneficiaries: Beneficiary[];
}

export interface CampaignNeed {
  item: string;
  qty: string;
}

export type CampaignStatus = 'Urgent' | 'Verified' | 'Ongoing' | 'Completed';

export interface Campaign {
  id: string;
  incidentId: string;
  incidentType: IncidentType;
  title: string;
  subtitle: string;
  barangay: string;
  purokName: string;
  coverImage: string | null;
  coverBlurhash?: string | null;
  status: CampaignStatus;
  /** Request categories this campaign covers; drives the Medical filter. */
  focus: RequestCategory[];
  goalAmount: number;
  raisedAmount: number;
  donors: number;
  householdsAffected: number;
  householdsServed: number;
  /** Next scheduled distribution, if any. */
  nextDistributionAt: string | null;
  needs: CampaignNeed[];
  /** Null when the barangay has not set a deadline (the backend stores none today). */
  daysLeft: number | null;
  about: string;
  recentDonors: { name: string; summary: string; at: string }[];
}

export interface Slot {
  date: string; // YYYY-MM-DD
  times: { id: string; label: string; available: boolean }[];
}

export type AlertSeverity = 'warning' | 'danger';

export interface DisasterAlert {
  id: string;
  incidentId: string | null;
  type: IncidentType;
  title: string;
  message: string;
  severity: AlertSeverity;
  evacuationCenter: string | null;
  /** Where it happened; null (or absent on older servers) when filed without a location. */
  location?: GeoPoint | null;
  issuedAt: string;
}

export interface Impact {
  donations: number;
  familiesHelped: number;
  totalGiven: number;
}

export type NotificationType = 'disaster_alert' | 'request_status' | 'donation_status' | 'general';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  status?: string | null;
  targetId?: string | null;
  createdAt: string;
  readAt: string | null;
}

export interface Preferences {
  soundAlerts: boolean;
  language: 'en' | 'fil';
}

export interface SearchResults {
  campaigns: Campaign[];
  requests: OpenRequest[];
}

export interface Paginated<T> {
  data: T[];
}

// ---------------------------------------------------------------------------
// Donor browsing: barangay → purok → verified need (GET /donor/...)

/** `person` for household-size requests filed in the app, `unit` for counted goods. */
export type NeedUnit = 'person' | 'unit';
export type AreaStatus = 'needs_help' | 'fully_pledged' | 'no_active_needs';
export const NEED_CATEGORIES = ['food_water', 'medical', 'rescue', 'shelter', 'other'] as const;

interface AreaSummary {
  /** Approved (verified) requests. */
  activeNeeds: number;
  /** Approved requests with quantity still open to pledges. */
  openNeeds: number;
  categories: RequestCategory[];
  topUrgency: Urgency | null;
  status: AreaStatus;
}

export interface DonorBarangay extends AreaSummary {
  id: string;
  name: string;
  municipality: string | null;
  address: string;
  purokCount: number;
}

export interface NeedTotals {
  requested: number;
  pledged: number;
  received: number;
  remaining: number;
}

export interface PurokNeedBreakdown extends NeedTotals {
  category: RequestCategory;
  unit: NeedUnit;
  requests: number;
}

export interface DonorPurok extends AreaSummary {
  id: string;
  name: string;
  barangayId: string;
  barangayName: string;
  needs: PurokNeedBreakdown[];
}

export interface PurokPage {
  data: DonorPurok[];
  meta: {
    currentPage: number;
    lastPage: number;
    perPage: number;
    total: number;
    barangay: { id: string; name: string; municipality: string | null; address: string };
  };
}

/** An approved request as donors see it — no names, addresses or free text. */
export interface Need {
  id: string;
  code: string;
  householdCode: string;
  barangayId: string;
  barangayName: string;
  purokId: string;
  purokName: string;
  category: RequestCategory;
  typeLabel: string;
  description: string;
  quantity: number;
  unit: NeedUnit;
  pledgedQuantity: number;
  receivedQuantity: number;
  remainingQuantity: number;
  urgency: Urgency;
  verified: boolean;
  verifiedAt: string | null;
  createdAt: string;
  status: RequestStatus;
  eligible: boolean;
  /** Goods SKUs that suit this need (cash always does). */
  acceptedItems: string[];
  campaignId: string | null;
}

export interface PurokNeeds {
  data: Need[];
  meta: { purok: { id: string; name: string; barangayId: string; barangayName: string } };
}
