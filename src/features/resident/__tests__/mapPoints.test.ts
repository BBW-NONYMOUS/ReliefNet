import { colors } from '@/theme/tokens';

import { buildMapPoints, filterPoints, parsePointId } from '../mapPoints';

import type { ActiveAlert } from '../api';
import type { EvacuationCenter, Incident } from '@/types/domain';

const alert = (over: Partial<ActiveAlert> = {}): ActiveAlert => ({
  id: '7',
  incidentId: '7',
  type: 'flood',
  title: 'Flood — Creekside',
  message: 'Water rising',
  severity: 'danger',
  evacuationCenter: null,
  location: { lat: 14.6, lng: 120.98, label: 'Creekside' },
  issuedAt: '2026-12-21T08:00:00+08:00',
  ...over,
});

const center = (over: Partial<EvacuationCenter> = {}): EvacuationCenter => ({
  id: 'c1',
  name: 'Barangay Gym',
  address: 'Main St',
  lat: 14.61,
  lng: 120.99,
  capacity: 200,
  ...over,
});

const report = (over: Partial<Incident> = {}): Incident => ({
  id: '9',
  code: 'I-9',
  type: 'fire',
  title: 'Fire — Purok 2',
  description: 'Smoke from a house',
  photos: [],
  location: { lat: 14.62, lng: 121, label: 'Purok 2' },
  purokId: 'p-1',
  householdsAffected: 1,
  status: 'Pending',
  reportedBy: 'Me',
  createdAt: '2026-12-21T07:00:00+08:00',
  ...over,
});

describe('buildMapPoints', () => {
  it('pins alerts, centres and open reports with kind-prefixed ids', () => {
    const points = buildMapPoints({ alerts: [alert()], centers: [center()], reports: [report()] });
    expect(points.map((p) => p.id)).toEqual(['alert:7', 'center:c1', 'report:9']);
    expect(points[0]).toMatchObject({ kind: 'alert', icon: 'flood', color: colors.danger });
    expect(points[2]).toMatchObject({ kind: 'report', icon: 'fire', color: colors.primary });
  });

  it('colours warning alerts amber', () => {
    const [p] = buildMapPoints({ alerts: [alert({ severity: 'warning' })], centers: [], reports: [] });
    expect(p?.color).toBe(colors.warning);
  });

  it('skips items without a usable location (null, missing, or the API 0,0 placeholder)', () => {
    const points = buildMapPoints({
      alerts: [alert({ location: null }), alert({ id: '8', incidentId: '8', location: undefined })],
      centers: [center({ lat: 0, lng: 0 })],
      reports: [report({ location: { lat: 0, lng: 0, label: '' } })],
    });
    expect(points).toEqual([]);
  });

  it('hides closed reports and reports already shown as an alert', () => {
    const points = buildMapPoints({
      alerts: [alert({ id: '9', incidentId: '9' })],
      centers: [],
      reports: [report({ id: '9' }), report({ id: '10', status: 'Resolved' }), report({ id: '11', status: 'Verified' })],
    });
    expect(points.map((p) => p.id)).toEqual(['alert:9', 'report:11']);
  });
});

describe('filterPoints / parsePointId', () => {
  const points = buildMapPoints({ alerts: [alert()], centers: [center()], reports: [report()] });

  it('filters by kind', () => {
    expect(filterPoints(points, 'all')).toHaveLength(3);
    expect(filterPoints(points, 'center').map((p) => p.id)).toEqual(['center:c1']);
  });

  it('parses ids back to kind and source id', () => {
    expect(parsePointId('report:inc:5')).toEqual({ kind: 'report', id: 'inc:5' });
    expect(parsePointId('other:1')).toBeNull();
    expect(parsePointId('plain')).toBeNull();
  });
});
