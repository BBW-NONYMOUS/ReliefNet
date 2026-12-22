import { Camera, Map, Marker, type CameraRef } from '@maplibre/maplibre-react-native';
import { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';

import { AssetImage } from '@/components/illustrations/AssetImage';
import { Icon } from '@/components/ui';
import { t } from '@/i18n';

import { MAP_STYLE_URL, RouteLine, UserDot, boundsOf, toLngLat } from './openFreeMap';

import type { Coords } from '@/services/location';
import type { Route } from '@/services/routing';
import type { EvacuationCenter } from '@/types/domain';

export interface EvacuationMapProps {
  centers: EvacuationCenter[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Resident's last fix; null until located or when denied. */
  userLocation: Coords | null;
  /** Route from the resident to the selected centre, when known. */
  route: Route | null;
  height?: number;
  testID?: string;
}

const FIT_PADDING = { top: 56, right: 40, bottom: 40, left: 40 };
const DEFAULT_CENTER: Coords = { lat: 6.5, lng: 124.4 };

/**
 * OpenFreeMap map of the barangay's evacuation centres with the resident's
 * position and the road route to the selected centre.
 */
export function EvacuationMap({
  centers,
  selectedId,
  onSelect,
  userLocation,
  route,
  height = 280,
  testID,
}: EvacuationMapProps) {
  const camera = useRef<CameraRef>(null);
  const ready = useRef(false);

  const fit = () => {
    if (!ready.current || !camera.current) return;
    const pts: Coords[] = route?.coords.length ? [...route.coords] : [];
    if (!pts.length) {
      if (userLocation) pts.push(userLocation);
      const selected = centers.find((c) => c.id === selectedId);
      if (selected) pts.push({ lat: selected.lat, lng: selected.lng });
      else centers.forEach((c) => pts.push({ lat: c.lat, lng: c.lng }));
    }
    if (pts.length === 1) {
      camera.current.flyTo({ center: toLngLat(pts[0]!), zoom: 15, duration: 400 });
      return;
    }
    const bounds = boundsOf(pts);
    if (bounds) camera.current.fitBounds(bounds, { padding: FIT_PADDING, duration: 500 });
  };

  // Re-frame whenever the route or the selection changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(fit, [route, selectedId, userLocation?.lat, userLocation?.lng, centers.length]);

  const first = centers[0];
  const initial = userLocation ?? (first ? { lat: first.lat, lng: first.lng } : DEFAULT_CENTER);

  return (
    <View
      style={{ height }}
      className="overflow-hidden rounded-card border border-border bg-muted"
      testID={testID}
    >
      <Map
        style={{ flex: 1 }}
        mapStyle={MAP_STYLE_URL}
        logo={false}
        compass
        scaleBar
        onDidFinishLoadingMap={() => {
          ready.current = true;
          fit();
        }}
        accessibilityLabel={t('resident.evacuationMapLabel')}
      >
        <Camera
          ref={camera}
          initialViewState={{ center: toLngLat(initial), zoom: userLocation || first ? 14 : 9 }}
        />
        <RouteLine route={route} />
        <UserDot at={userLocation} />
        {centers.map((c) => {
          const selected = c.id === selectedId;
          return (
            <Marker
              key={c.id}
              id={`center-${c.id}`}
              lngLat={[c.lng, c.lat]}
              anchor="bottom"
              onPress={() => onSelect(c.id)}
              accessibilityLabel={c.name}
            >
              <AssetImage
                name="pin_relief_center"
                width={selected ? 44 : 36}
                height={selected ? 52 : 44}
              />
            </Marker>
          );
        })}
      </Map>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('resident.recenter')}
        onPress={fit}
        hitSlop={8}
        className="absolute bottom-3 right-3 h-11 w-11 items-center justify-center rounded-full bg-card shadow-hard-4"
        style={{ boxShadow: '0 4px 12px rgba(18, 24, 38, 0.18)' }}
      >
        <Icon name="locate" size={20} color="primary" />
      </Pressable>
    </View>
  );
}
