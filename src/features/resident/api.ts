import { ApiError, api, pathId, type OwnedRequestConfig } from '@/services/api';

import type {
  AssistanceRequest,
  DisasterAlert,
  Incident,
  RequestCategory,
  RequestStatus,
  RequestUpdate,
  Urgency,
} from '@/types/domain';

type Wrapped<T> = { data: T };

export interface ActiveAlert extends DisasterAlert {
  markedSafe?: boolean;
}

export interface LinkedRequest {
  id: string;
  code: string;
  category: RequestCategory;
  urgency: Urgency;
  householdMembers: number;
  status: RequestStatus;
  mine: boolean;
}

/** One status change of an incident. `by` is the official's role; `note` is only sent to the reporter. */
export interface IncidentTimelineEntry {
  status: string;
  label: string;
  at: string | null;
  by: string | null;
  note: string | null;
}

export interface IncidentDetail extends Incident {
  purokName: string;
  /** Every status change with its date. Older servers do not send it. */
  timeline?: IncidentTimelineEntry[];
  linkedRequests: LinkedRequest[];
}

/** Everything needed to POST an incident — also the offline outbox payload. */
export interface IncidentPayload {
  type: string;
  description: string;
  lat: number | null;
  lng: number | null;
  locationLabel: string;
  purokId: string;
  householdsAffected: number;
  photos: { uri: string; width: number; height: number }[];
  /** Client id so a retried upload can't create a duplicate on the server. */
  clientRef: string;
}

export interface RequestPayload {
  category: RequestCategory;
  urgency: Urgency;
  householdMembers: number;
  vulnerableMembers: number;
  details: string;
  incidentId: string | null;
  clientRef: string;
}

export async function fetchAlerts(purokId: string): Promise<ActiveAlert[]> {
  const { data } = await api.get<Wrapped<ActiveAlert[]>>('/alerts', { params: { purokId } });
  return data.data;
}

export async function markSafe(alertId: string): Promise<void> {
  await api.post(`/alerts/${pathId(alertId)}/safe`);
}

export async function createIncident(p: IncidentPayload, ownerId?: string): Promise<Incident> {
  const form = new FormData();
  form.append('type', p.type);
  form.append('description', p.description);
  if (p.lat != null && p.lng != null) {
    form.append('lat', String(p.lat));
    form.append('lng', String(p.lng));
  }
  form.append('locationLabel', p.locationLabel);
  form.append('purokId', p.purokId);
  form.append('householdsAffected', String(p.householdsAffected));
  form.append('clientRef', p.clientRef);
  p.photos.forEach((photo, i) => {
    // React Native FormData file part
    form.append('photos[]', {
      uri: photo.uri,
      name: `photo-${i + 1}.jpg`,
      type: 'image/jpeg',
    } as unknown as Blob);
  });
  const { data } = await api.post<Wrapped<Incident>>('/incidents', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60_000,
    _ownerId: ownerId,
  } as OwnedRequestConfig);
  if (!data?.data?.id)
    throw new ApiError(
      'server',
      'The server did not confirm the saved report. It will be retried.',
    );
  return data.data;
}

export async function fetchMyIncidents(): Promise<Incident[]> {
  const { data } = await api.get<Wrapped<Incident[]>>('/me/incidents');
  return data.data;
}

export async function fetchIncident(id: string): Promise<IncidentDetail> {
  const { data } = await api.get<Wrapped<IncidentDetail>>(`/incidents/${pathId(id)}`);
  return data.data;
}

export async function createAssistanceRequest(
  p: RequestPayload,
  ownerId?: string,
): Promise<AssistanceRequest> {
  const { data } = await api.post<Wrapped<AssistanceRequest>>('/assistance-requests', p, {
    _ownerId: ownerId,
  } as OwnedRequestConfig);
  if (!data?.data?.id)
    throw new ApiError(
      'server',
      'The server did not confirm the saved request. It will be retried.',
    );
  return data.data;
}

export async function fetchMyRequests(): Promise<AssistanceRequest[]> {
  const { data } = await api.get<Wrapped<AssistanceRequest[]>>('/me/requests');
  return data.data;
}

export async function fetchRequest(id: string): Promise<AssistanceRequest> {
  const { data } = await api.get<Wrapped<AssistanceRequest>>(`/assistance-requests/${pathId(id)}`);
  return data.data;
}

/** Edit while Pending, or answer the barangay's question (NeedsInfo → Pending). */
export async function updateRequest(
  id: string,
  changes: RequestUpdate,
): Promise<AssistanceRequest> {
  const { data } = await api.patch<Wrapped<AssistanceRequest>>(
    `/assistance-requests/${pathId(id)}`,
    changes,
  );
  return data.data;
}

export async function cancelRequest(id: string): Promise<AssistanceRequest> {
  const { data } = await api.post<Wrapped<AssistanceRequest>>(`/assistance-requests/${pathId(id)}/cancel`);
  return data.data;
}
