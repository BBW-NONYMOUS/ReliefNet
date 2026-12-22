import { GeoJSONSource, Layer, Marker, type LngLat, type LngLatBounds } from '@maplibre/maplibre-react-native';
import { View } from 'react-native';

import { colors } from '@/theme/tokens';

import type { Coords } from '@/services/location';
import type { Route } from '@/services/routing';

/**
 * Shared pieces for the MapLibre maps. Tiles come from OpenFreeMap
 * (https://openfreemap.org): free vector tiles from OpenStreetMap, with no API
 * key and no usage limit. The style's attribution (© OpenMapTiles, © OpenStreetMap)
 * stays visible through MapLibre's attribution button, which the terms require.
 */
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

export const toLngLat = (c: Coords): LngLat => [c.lng, c.lat];

/** Smallest box around the points; widened a little so a single point still frames. */
export function boundsOf(points: Coords[]): LngLatBounds | null {
  if (points.length === 0) return null;
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const p of points) {
    west = Math.min(west, p.lng);
    east = Math.max(east, p.lng);
    south = Math.min(south, p.lat);
    north = Math.max(north, p.lat);
  }
  const pad = 0.002; // ≈200 m
  if (east - west < pad) {
    west -= pad;
    east += pad;
  }
  if (north - south < pad) {
    south -= pad;
    north += pad;
  }
  return [west, south, east, north];
}

/**
 * Route polyline: a white casing under a coloured line so it reads on any
 * tile. Road routes are solid; the straight-line fallback is dashed and grey.
 */
export function RouteLine({ route, id = 'route' }: { route: Route | null; id?: string }) {
  if (!route || route.coords.length < 2) return null;
  const road = route.source === 'road';
  return (
    <GeoJSONSource
      id={`${id}-source`}
      data={{
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: route.coords.map(toLngLat) },
      }}
    >
      <Layer
        id={`${id}-casing`}
        type="line"
        layout={{ 'line-join': 'round', 'line-cap': 'round' }}
        paint={{ 'line-color': '#ffffff', 'line-width': 9, 'line-opacity': 0.9 }}
      />
      <Layer
        id={`${id}-line`}
        type="line"
        layout={{ 'line-join': 'round', 'line-cap': 'round' }}
        paint={{
          'line-color': road ? colors.primary : colors['text-secondary'],
          'line-width': 5,
          ...(road ? {} : { 'line-dasharray': [2, 1.5] }),
        }}
      />
    </GeoJSONSource>
  );
}

/** "You are here" dot drawn from the fix we already track (no second GPS listener). */
export function UserDot({ at }: { at: Coords | null }) {
  if (!at) return null;
  return (
    <Marker id="me" lngLat={toLngLat(at)} anchor="center">
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: '#2563eb',
          borderWidth: 3,
          borderColor: '#ffffff',
          boxShadow: '0 1px 4px rgba(18, 24, 38, 0.35)',
        }}
      />
    </Marker>
  );
}
