import { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import { MapIllustration } from '@/components/illustrations';
import { AssetImage } from '@/components/illustrations/AssetImage';
import { Icon, Text, type IconName } from '@/components/ui';
import { t } from '@/i18n';
import { env } from '@/lib/env';
import { colors } from '@/theme/tokens';

import type { Coords } from '@/services/location';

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
  testID?: string;
}

const FIT_PADDING = { top: 72, right: 48, bottom: 200, left: 48 };

/**
 * Full-height map of the resident's area: active alerts, evacuation centres
 * and their own reports. Falls back to the illustration on Android builds
 * without a Google Maps key (see env.mapsEnabled).
 */
export function AreaMap({ points, selectedId, onSelect, userLocation, testID }: AreaMapProps) {
  const map = useRef<MapView>(null);
  const ready = useRef(false);

  const fit = () => {
    if (!ready.current || !map.current) return;
    const pts: Coords[] = points.map((p) => ({ lat: p.lat, lng: p.lng }));
    if (userLocation) pts.push(userLocation);
    const only = pts.length === 1 ? pts[0] : undefined;
    if (only) {
      map.current.animateToRegion(
        { latitude: only.lat, longitude: only.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 },
        400,
      );
      return;
    }
    if (pts.length === 0) return;
    map.current.fitToCoordinates(
      pts.map((p) => ({ latitude: p.lat, longitude: p.lng })),
      { edgePadding: FIT_PADDING, animated: true },
    );
  };

  // Re-frame when the set of pins changes (filter switch, new alert) or we first locate.
  const pinKey = points.map((p) => p.id).join('|');
  const located = Boolean(userLocation);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(fit, [pinKey, located]);

  // Centre on a pin picked from outside the map (e.g. the summary card list).
  useEffect(() => {
    const p = points.find((x) => x.id === selectedId);
    if (!p || !ready.current || !map.current) return;
    map.current.animateCamera({ center: { latitude: p.lat, longitude: p.lng } }, { duration: 300 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  if (!env.mapsEnabled) {
    return (
      <View className="flex-1 gap-2 px-4" testID={testID}>
        <View className="flex-1 overflow-hidden rounded-card bg-muted">
          <MapIllustration />
        </View>
        <Text variant="label" tone="secondary">
          {t('map.unavailable')}
        </Text>
      </View>
    );
  }

  const first = points[0];
  const initial = userLocation ?? (first ? { lat: first.lat, lng: first.lng } : null);

  return (
    <View className="flex-1 bg-muted" testID={testID}>
      <MapView
        ref={map}
        provider={process.env.EXPO_OS === 'android' ? PROVIDER_GOOGLE : undefined}
        style={{ flex: 1 }}
        initialRegion={
          initial
            ? {
                latitude: initial.lat,
                longitude: initial.lng,
                latitudeDelta: 0.03,
                longitudeDelta: 0.03,
              }
            : undefined
        }
        onMapReady={() => {
          ready.current = true;
          fit();
        }}
        onPress={(e) => {
          // Taps on a marker also bubble here on iOS; only clear on open map.
          if (e.nativeEvent.action !== 'marker-press') onSelect(null);
        }}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass
        showsScale
        loadingEnabled
        loadingIndicatorColor={colors.primary}
        toolbarEnabled={false}
        moveOnMarkerPress={false}
        accessibilityLabel={t('map.label')}
      >
        {points.map((p) => {
          const selected = p.id === selectedId;
          return (
            <Marker
              key={p.id}
              identifier={p.id}
              coordinate={{ latitude: p.lat, longitude: p.lng }}
              anchor={{ x: 0.5, y: p.kind === 'center' ? 1 : 0.5 }}
              zIndex={selected ? 20 : p.kind === 'alert' ? 10 : 5}
              onPress={() => onSelect(p.id)}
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
      </MapView>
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
