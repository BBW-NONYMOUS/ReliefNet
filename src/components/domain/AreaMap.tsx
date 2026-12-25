import { Camera, Map, Marker, type CameraRef } from '@maplibre/maplibre-react-native';
import { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';

import { AssetImage } from '@/components/illustrations/AssetImage';
import { Icon, type IconName } from '@/components/ui';
import { t } from '@/i18n';
import { colors } from '@/theme/tokens';

import { MAP_PITCH, MapViewToggle, useMapViewStore } from './mapView';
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
  /**
   * Pin the resident is placing (report screen). When `onDraftPinChange` is set,
   * tapping or long-pressing open map moves this pin.
   */
  draftPin?: Coords | null;
  onDraftPinChange?: (c: Coords) => void;
  /** Where to look before anything is on the map (barangay centre). */
  fallbackCenter?: Coords;
  /** Space covered by floating UI above / below the map, kept clear when framing pins. */
  insets?: { top: number; bottom: number };
  testID?: string;
}

const SIDE_PADDING = 48;
/** Sultan Kudarat, used only until we have a pin or a GPS fix. */
const DEFAULT_CENTER: Coords = { lat: 6.5, lng: 124.4 };

/**
 * Full-height OpenFreeMap map of the resident's area: active alerts,
 * evacuation centres, their own reports, the route to a picked centre and,
 * on the report screen, the pin being placed.
 */
export function AreaMap({
  points,
  selectedId,
  onSelect,
  userLocation,
  route,
  draftPin,
  onDraftPinChange,
  fallbackCenter,
  insets = { top: 0, bottom: 0 },
  testID,
}: AreaMapProps) {
  const camera = useRef<CameraRef>(null);
  const ready = useRef(false);
  const view = useMapViewStore((s) => s.view);
  const pitch = MAP_PITCH[view];
  // Marker taps also reach the map's onPress on some platforms; ignore that echo.
  const markerPressedAt = useRef(0);
  // Last pin placed by a tap on the map itself: no need to re-centre under the finger.
  const placedOnMap = useRef('');

  const padding = {
    top: insets.top + 72,
    right: SIDE_PADDING,
    bottom: insets.bottom + 48,
    left: SIDE_PADDING,
  };

  const fit = () => {
    if (!ready.current || !camera.current) return;
    const pts: Coords[] = route?.coords.length
      ? [...route.coords]
      : points.map((p) => ({ lat: p.lat, lng: p.lng }));
    if (userLocation) pts.push(userLocation);
    if (draftPin) pts.push(draftPin);
    if (pts.length === 1) {
      camera.current.flyTo({ center: toLngLat(pts[0]!), zoom: 15, pitch, padding, duration: 400 });
      return;
    }
    const bounds = boundsOf(pts);
    if (bounds) camera.current.fitBounds(bounds, { pitch, padding, duration: 500 });
  };

  // Re-frame when the set of pins changes (new alert), we first locate, or a route arrives.
  const pinKey = points.map((p) => p.id).join('|');
  const located = Boolean(userLocation);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(fit, [pinKey, located, route]);

  // Tilt or flatten when the view is switched; a drawn route is re-framed so it stays in sight.
  useEffect(() => {
    if (!ready.current || !camera.current) return;
    if (route?.coords.length) fit();
    else void camera.current.setStop({ pitch, duration: 400, easing: 'ease' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pitch]);

  // Centre on a pin picked from outside the map (e.g. the summary card list).
  useEffect(() => {
    const p = points.find((x) => x.id === selectedId);
    if (!p || !ready.current || !camera.current || route) return;
    camera.current.easeTo({ center: [p.lng, p.lat], pitch, padding, duration: 300 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // Follow the report pin when it is set from outside the map (GPS, restored draft).
  const draftKey = draftPin ? `${draftPin.lat},${draftPin.lng}` : '';
  useEffect(() => {
    if (!draftPin || draftKey === placedOnMap.current) return;
    if (!ready.current || !camera.current) return;
    camera.current.flyTo({ center: toLngLat(draftPin), zoom: 16, pitch, padding, duration: 400 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);

  const placePin = ([lng, lat]: [number, number]) => {
    if (!onDraftPinChange) return;
    placedOnMap.current = `${lat},${lng}`;
    onDraftPinChange({ lat, lng });
  };

  const first = points[0];
  const initial =
    draftPin ??
    userLocation ??
    (first ? { lat: first.lat, lng: first.lng } : (fallbackCenter ?? DEFAULT_CENTER));
  const zoomedIn = Boolean(draftPin || userLocation || first || fallbackCenter);

  return (
    <View className="flex-1 bg-muted" testID={testID}>
      <Map
        style={{ flex: 1 }}
        mapStyle={MAP_STYLE_URL}
        logo={false}
        touchPitch={view === '3d'}
        compass
        compassPosition={{ top: insets.top + 72, right: 20 }}
        scaleBar
        scaleBarPosition={{ top: insets.top + 12, left: 52 }}
        // OpenFreeMap's terms need the attribution visible, so keep it clear of floating UI.
        attributionPosition={{ top: insets.top + 12, left: 12 }}
        onDidFinishLoadingMap={() => {
          ready.current = true;
          fit();
        }}
        onPress={(e) => {
          if (Date.now() - markerPressedAt.current < 400) return;
          // With a pin card open, the first tap just closes it so the report pin doesn't jump.
          if (selectedId || !onDraftPinChange) onSelect(null);
          else placePin(e.nativeEvent.lngLat);
        }}
        onLongPress={(e) => {
          onSelect(null);
          placePin(e.nativeEvent.lngLat);
        }}
        accessibilityLabel={t('map.label')}
      >
        <Camera
          ref={camera}
          initialViewState={{ center: toLngLat(initial), zoom: zoomedIn ? 14 : 9, pitch }}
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
                <RoundPin
                  icon={p.icon ?? 'alert'}
                  color={p.color ?? colors.danger}
                  selected={selected}
                />
              )}
            </Marker>
          );
        })}
        {onDraftPinChange && draftPin ? (
          <Marker
            id="draft-pin"
            lngLat={toLngLat(draftPin)}
            anchor="bottom"
            accessibilityLabel={t('resident.affectedArea')}
            testID="area-map-draft-pin"
          >
            <AssetImage name="pin_urgent_request" width={36} height={44} />
          </Marker>
        ) : null}
      </Map>
      {/* Below the attribution button and scale bar. */}
      <MapViewToggle style={{ top: insets.top + 48, left: 12 }} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('map.showAll')}
        onPress={fit}
        hitSlop={8}
        className="absolute right-4 h-11 w-11 items-center justify-center rounded-full bg-card"
        style={{ top: insets.top + 16, boxShadow: '0 4px 12px rgba(18, 24, 38, 0.18)' }}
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
