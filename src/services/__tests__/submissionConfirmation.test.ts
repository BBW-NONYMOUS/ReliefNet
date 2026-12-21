import { createDonation, type DonationPayload } from '@/features/donor/api';
import { createAssistanceRequest, createIncident, type IncidentPayload, type RequestPayload } from '@/features/resident/api';

import { api, ApiError } from '../api';

jest.mock('../api', () => {
  const actual = jest.requireActual('../api');
  return { ...actual, api: { post: jest.fn() } };
});

beforeEach(() => jest.mocked(api.post).mockResolvedValue({ data: '<html>Gateway unavailable</html>' }));

it('does not treat an unexpected HTTP 200 as a saved assistance request', async () => {
  const payload: RequestPayload = { category: 'food_water', urgency: 'normal', householdMembers: 3, vulnerableMembers: 0, details: 'Food', incidentId: null, clientRef: 'saved-request' };
  await expect(createAssistanceRequest(payload)).rejects.toMatchObject({ kind: 'server' });
});

it('does not treat an unexpected HTTP 200 as a saved incident report', async () => {
  const payload: IncidentPayload = { type: 'flood', description: 'Water has entered the house.', lat: null, lng: null, locationLabel: 'Riverside', purokId: '1', householdsAffected: 1, photos: [], clientRef: 'saved-incident' };
  await expect(createIncident(payload)).rejects.toBeInstanceOf(ApiError);
});

it('does not treat an unexpected HTTP 200 as a confirmed goods pledge', async () => {
  const payload: DonationPayload = { campaignId: '1', items: [{ sku: 'rice', qty: 5 }], cashAmount: null, paymentMethod: null, deliveryMethod: 'dropoff', scheduledAt: null, slotId: null, clientRef: 'saved-pledge', returnUrl: '' };
  await expect(createDonation(payload)).rejects.toMatchObject({ kind: 'server' });
});
