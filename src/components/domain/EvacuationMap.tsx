import { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';

import { MapIllustration } from '@/components/illustrations';
import { AssetImage } from '@/components/illustrations/AssetImage';
import { Icon, Text } from '@/components/ui';
import { t } from '@/i18n';
import { env } from '@/lib/env';
import { colors } from '@/theme/tokens';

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

/**
 * Real map of the barangay's evacuation centres with the resident's position
 * and the road route to the selected centre. Falls back to the illustration on
 * Android builds without a Google Maps key (see env.mapsEnabled).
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
  const map = useRef<MapView>(null);
  const ready = useRef(false);

  const fit = () => {
    if (!ready.current || !map.current) return;
    const pts: Coords[] = route?.coords ?? [];
    if (!pts.length) {
      if (userLocation) pts.push(userLocation);
      const selected = centers.find((c) => c.id === selectedId);
      if (selected) pts.push({ lat: selected.lat, lng: selected.lng });
      else centers.forEach((c) => pts.push({ lat: c.lat, lng: c.lng }));
    }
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

  // Re-frame whenever the route or the selection changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(fit, [route, selectedId, userLocation?.lat, userLocation?.lng, centers.length]);

  if (!env.mapsEnabled) {
    return (
      <View className="gap-2" testID={testID}>
        <View style={{ height }} className="overflow-hidden rounded-card bg-muted">
          <MapIllustration />
        </View>
        <Text variant="label" tone="secondary">
          {t('resident.mapUnavailable')}
        </Text>
      </View>
    );
  }

  const first = centers[0];
  const initial = userLocation ?? (first ? { lat: first.lat, lng: first.lng } : null);

  return (
    <View
      style={{ height }}
      className="overflow-hidden rounded-card border border-border bg-muted"
      testID={testID}
    >
      <MapView
        ref={map}
        provider={process.env.EXPO_OS === 'android' ? PROVIDER_GOOGLE : undefined}
        style={{ flex: 1 }}
        initialRegion={
          initial
            ? {
                latitude: initial.lat,
                longitude: initial.lng,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
              }
            : undefined
        }
        onMapReady={() => {
          ready.current = true;
          fit();
        }}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass
        showsScale
        loadingEnabled
        loadingIndicatorColor={colors.primary}
        toolbarEnabled={false}
        moveOnMarkerPress={false}
        accessibilityLabel={t('resident.evacuationMapLabel')}
      >
        {route && route.coords.length >= 2 ? (
          <>
            {/* White casing under the line keeps it readable over any map style. */}
            <Polyline
              coordinates={route.coords.map((c) => ({ latitude: c.lat, longitude: c.lng }))}
              strokeColor="rgba(255,255,255,0.9)"
              strokeWidth={9}
              lineJoin="round"
              lineCap="round"
              zIndex={1}
            />
            <Polyline
              coordinates={route.coords.map((c) => ({ latitude: c.lat, longitude: c.lng }))}
              strokeColor={route.source === 'road' ? colors.primary : colors['text-secondary']}
              strokeWidth={5}
              lineJoin="round"
              lineCap="round"
              lineDashPattern={route.source === 'road' ? undefined : [12, 10]}
              zIndex={2}
            />
          </>
        ) : null}
        {centers.map((c) => {
          const selected = c.id === selectedId;
          return (
            <Marker
              key={c.id}
              identifier={c.id}
              coordinate={{ latitude: c.lat, longitude: c.lng }}
              title={c.name}
              description={c.address}
              anchor={{ x: 0.5, y: 1 }}
              zIndex={selected ? 10 : 5}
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
      </MapView>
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
