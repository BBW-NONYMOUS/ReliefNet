import { env } from '@/lib/env';

import { isOnline } from './network';
import type { Coords } from './location';

/**
 * Road routing for the evacuation map.
 *
 * Geometry comes from an OSRM server (OpenStreetMap road network). The default
 * is the public demo at router.project-osrm.org, which is fine for development
 * and small deployments but has no uptime guarantee; set ROUTING_URL to a
 * self-hosted OSRM (or any OSRM-compatible endpoint) for production.
 *
 * When routing is unreachable (offline, server down, no road within reach) we
 * fall back to a straight line so the resident still sees direction and a
 * distance estimate instead of nothing.
 */

export type TravelMode = 'walk' | 'drive';

export type RouteSource = 'road' | 'straight';

export interface Route {
  /** Polyline to draw, from origin to destination. */
  coords: Coords[];
  /** Metres along the polyline. */
  distanceM: number;
  /** Seconds for the chosen travel mode. */
  durationS: number;
  source: RouteSource;
}

/** Average speeds used when OSRM has no estimate for the mode. */
const WALK_M_PER_S = 1.25; // ≈ 4.5 km/h, a family carrying bags
const DRIVE_M_PER_S = 7; // ≈ 25 km/h on barangay roads

const EARTH_RADIUS_M = 6_371_000;

/** Great-circle distance in metres. */
export function haversineM(a: Coords, b: Coords): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** "850 m" under a kilometre, otherwise "2.4 km". */
export function formatDistance(metres: number): string {
  if (!Number.isFinite(metres) || metres < 0) return '—';
  if (metres < 1000) return `${Math.round(metres / 10) * 10} m`;
  const km = metres / 1000;
  return `${km < 10 ? km.toFixed(1).replace(/\.0$/, '') : Math.round(km)} km`;
}

/** "4 min", "35 min", "1 h 10 min". */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  const min = Math.max(1, Math.round(seconds / 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const rest = min % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

export function estimateDuration(distanceM: number, mode: TravelMode): number {
  return distanceM / (mode === 'walk' ? WALK_M_PER_S : DRIVE_M_PER_S);
}

/**
 * Round to ~11 m so small GPS jitter maps to the same cache key and we do not
 * re-request a route every time the blue dot wobbles.
 */
export function snapCoords(c: Coords): Coords {
  return { lat: Number(c.lat.toFixed(4)), lng: Number(c.lng.toFixed(4)) };
}

export function straightRoute(from: Coords, to: Coords, mode: TravelMode): Route {
  const distanceM = haversineM(from, to);
  return {
    coords: [from, to],
    distanceM,
    durationS: estimateDuration(distanceM, mode),
    source: 'straight',
  };
}

interface OsrmResponse {
  code: string;
  routes?: {
    distance: number;
    duration: number;
    geometry: { coordinates: [number, number][] };
  }[];
}

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Road route between two points. The public OSRM demo only serves the car
 * profile, so walking time is estimated from the road distance; driving time
 * uses OSRM's own estimate.
 */
export async function fetchRoute(from: Coords, to: Coords, mode: TravelMode): Promise<Route> {
  if (!isOnline() || !env.routingUrl) return straightRoute(from, to, mode);

  const path = `${from.lng},${from.lat};${to.lng},${to.lat}`;
  const url = `${env.routingUrl}/route/v1/driving/${path}?overview=full&geometries=geojson&steps=false`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return straightRoute(from, to, mode);
    const body = (await res.json()) as OsrmResponse;
    const best = body.code === 'Ok' ? body.routes?.[0] : undefined;
    if (!best || best.geometry.coordinates.length < 2) return straightRoute(from, to, mode);

    const coords = best.geometry.coordinates.map(([lng, lat]) => ({ lat, lng }));
    // OSRM snaps both ends to the nearest road; keep the true endpoints so the
    // line starts under the blue dot and ends on the centre's pin.
    coords.unshift(from);
    coords.push(to);
    return {
      coords,
      distanceM: best.distance,
      durationS: mode === 'drive' ? best.duration : estimateDuration(best.distance, 'walk'),
      source: 'road',
    };
  } catch {
    return straightRoute(from, to, mode);
  } finally {
    clearTimeout(timer);
  }
}
