import { colors } from '@/theme/tokens';

import { incidentIcon } from '../shared/labels';

import type { ActiveAlert } from './api';
import type { MapPoint } from '@/components/domain/AreaMap';
import type { EvacuationCenter, Incident, IncidentStatus } from '@/types/domain';

export type MapFilter = 'all' | 'alert' | 'center' | 'report';

/** Reports still being handled; closed ones would only clutter the map. */
const OPEN_REPORT: IncidentStatus[] = ['Pending', 'Verified'];

/** The API sends 0,0 for a report filed without coordinates. */
const located = (lat: number | null | undefined, lng: number | null | undefined) =>
  typeof lat === 'number' &&
  typeof lng === 'number' &&
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  !(lat === 0 && lng === 0);

export interface MapSources {
  alerts: ActiveAlert[];
  centers: EvacuationCenter[];
  reports: Incident[];
}

/**
 * Pins for the resident area map (Report screen). Ids are prefixed by kind so an alert and the
 * resident's own report of the same incident can't collide; a report that is
 * already shown as an alert is dropped.
 */
export function buildMapPoints({ alerts, centers, reports }: MapSources): MapPoint[] {
  const alertIncidents = new Set(alerts.map((a) => a.incidentId).filter(Boolean));

  const alertPins: MapPoint[] = alerts.flatMap((a) =>
    a.location && located(a.location.lat, a.location.lng)
      ? [
          {
            id: `alert:${a.id}`,
            kind: 'alert' as const,
            lat: a.location.lat,
            lng: a.location.lng,
            title: a.title,
            icon: incidentIcon[a.type] ?? 'alert',
            color: a.severity === 'danger' ? colors.danger : colors.warning,
          },
        ]
      : [],
  );

  const centerPins: MapPoint[] = centers.flatMap((c) =>
    located(c.lat, c.lng)
      ? [{ id: `center:${c.id}`, kind: 'center' as const, lat: c.lat, lng: c.lng, title: c.name }]
      : [],
  );

  const reportPins: MapPoint[] = reports.flatMap((r) =>
    OPEN_REPORT.includes(r.status) &&
    !alertIncidents.has(r.id) &&
    located(r.location?.lat, r.location?.lng)
      ? [
          {
            id: `report:${r.id}`,
            kind: 'report' as const,
            lat: r.location.lat,
            lng: r.location.lng,
            title: r.title,
            icon: incidentIcon[r.type] ?? 'alert',
            color: colors.primary,
          },
        ]
      : [],
  );

  return [...alertPins, ...centerPins, ...reportPins];
}

export function filterPoints(points: MapPoint[], filter: MapFilter): MapPoint[] {
  return filter === 'all' ? points : points.filter((p) => p.kind === filter);
}

/** `alert:42` → { kind: 'alert', id: '42' } */
export function parsePointId(id: string): { kind: MapPoint['kind']; id: string } | null {
  const i = id.indexOf(':');
  if (i < 0) return null;
  const kind = id.slice(0, i);
  if (kind !== 'alert' && kind !== 'center' && kind !== 'report') return null;
  return { kind, id: id.slice(i + 1) };
}
