import { Camera, Map, Marker, type CameraRef } from '@maplibre/maplibre-react-native';
import { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';

import { AssetImage } from '@/components/illustrations/AssetImage';
import { Icon, type IconName } from '@/components/ui';
import { t } from '@/i18n';
import { colors } from '@/theme/tokens';

import { MAP_STYLE_URL, RouteLine, UserDot, boundsOf, toLngLat } from './openFreeMap';

import type { Coords } from '@/services/location';
import type { Route } from '@/services/routing';

export type MapPointKind = 'alert' | 'center' | 'report';

/** One pin on the resident area map. `id` must be unique across kinds. */
export interface MapPoint {
  id: string;
  kind: MapPointKind;
  lat: number;
  lng: number;
  title: string;
  /** Pin glyph for alerts and reports (incident type icon). */
  icon?: IconName;
  /** Pin fill for alerts and reports. */
  color?: string;
}

export interface AreaMapProps {
  points: MapPoint[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Resident's last fix; null until located or when denied. */
  userLocation: Coords | null;
  /** Road route from the resident to the selected evacuation centre, when known. */
  route?: Route | null;
  testID?: string;
}

const FIT_PADDING = { top: 72, right: 48, bottom: 200, left: 48 };
/** Sultan Kudarat, used only until we have a pin or a GPS fix. */
const DEFAULT_CENTER: Coords = { lat: 6.5, lng: 124.4 };

/**
 * Full-height OpenFreeMap map of the resident's area: active alerts,
 * evacuation centres, their own reports and the route to a picked centre.
 */
export function AreaMap({ points, selectedId, onSelect, userLocation, route, testID }: AreaMapProps) {
  const camera = useRef<CameraRef>(null);
  const ready = useRef(false);
  // Marker taps also reach the map's onPress on some platforms; ignore that echo.
  const markerPressedAt = useRef(0);

  const fit = () => {
    if (!ready.current || !camera.current) return;
    const pts: Coords[] = route?.coords.length ? [...route.coords] : points.map((p) => ({ lat: p.lat, lng: p.lng }));
    if (userLocation) pts.push(userLocation);
    if (pts.length === 1) {
      camera.current.flyTo({ center: toLngLat(pts[0]!), zoom: 15, duration: 400 });
      return;
    }
    const bounds = boundsOf(pts);
    if (bounds) camera.current.fitBounds(bounds, { padding: FIT_PADDING, duration: 500 });
  };

  // Re-frame when the set of pins changes (filter switch, new alert), we first locate, or a route arrives.
  const pinKey = points.map((p) => p.id).join('|');
  const located = Boolean(userLocation);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(fit, [pinKey, located, route]);

  // Centre on a pin picked from outside the map (e.g. the summary card list).
  useEffect(() => {
    const p = points.find((x) => x.id === selectedId);
    if (!p || !ready.current || !camera.current || route) return;
    camera.current.easeTo({ center: [p.lng, p.lat], duration: 300 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const first = points[0];
  const initial = userLocation ?? (first ? { lat: first.lat, lng: first.lng } : DEFAULT_CENTER);

  return (
    <View className="flex-1 bg-muted" testID={testID}>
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
        onPress={() => {
          if (Date.now() - markerPressedAt.current > 400) onSelect(null);
        }}
        accessibilityLabel={t('map.label')}
      >
        <Camera
          ref={camera}
          initialViewState={{ center: toLngLat(initial), zoom: userLocation || first ? 14 : 9 }}
        />
        <RouteLine route={route ?? null} />
        <UserDot at={userLocation} />
        {points.map((p) => {
          const selected = p.id === selectedId;
          return (
            <Marker
              key={p.id}
              id={p.id}
              lngLat={[p.lng, p.lat]}
              anchor={p.kind === 'center' ? 'bottom' : 'center'}
              onPress={() => {
                markerPressedAt.current = Date.now();
                onSelect(p.id);
              }}
              accessibilityLabel={p.title}
            >
              {p.kind === 'center' ? (
                <AssetImage
                  name="pin_relief_center"
                  width={selected ? 44 : 36}
                  height={selected ? 52 : 44}
                />
              ) : (
                <RoundPin icon={p.icon ?? 'alert'} color={p.color ?? colors.danger} selected={selected} />
              )}
            </Marker>
          );
        })}
      </Map>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('map.showAll')}
        onPress={fit}
        hitSlop={8}
        className="absolute right-4 top-4 h-11 w-11 items-center justify-center rounded-full bg-card"
        style={{ boxShadow: '0 4px 12px rgba(18, 24, 38, 0.18)' }}
        testID="area-map-fit"
      >
        <Icon name="locate" size={20} color="primary" />
      </Pressable>
    </View>
  );
}

/** Circular hazard / report pin with the incident glyph; white ring keeps it legible on any tile. */
function RoundPin({ icon, color, selected }: { icon: IconName; color: string; selected: boolean }) {
  const size = selected ? 42 : 34;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        borderWidth: 3,
        borderColor: colors.inverse,
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 2px 6px rgba(18, 24, 38, 0.3)',
      }}
    >
      <Icon name={icon} size={selected ? 20 : 16} color="inverse" strokeWidth={2.4} />
    </View>
  );
}
