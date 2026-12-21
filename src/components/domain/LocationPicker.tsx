import { View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import { MapIllustration } from '@/components/illustrations';
import { AssetImage } from '@/components/illustrations/AssetImage';
import { Icon, Text } from '@/components/ui';
import { t } from '@/i18n';
import { env } from '@/lib/env';
import { colors } from '@/theme/tokens';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface LocationPickerProps {
  value: LatLng | null;
  /** Where to centre before a fix exists (barangay centre). */
  fallbackCenter: LatLng;
  onChange: (v: LatLng) => void;
  height?: number;
}

/**
 * Map preview with a draggable pin. Without a Google Maps key on Android the
 * map would render blank, so we show the illustrated map and the coordinates.
 */
export function LocationPicker({
  value,
  fallbackCenter,
  onChange,
  height = 160,
}: LocationPickerProps) {
  const center = value ?? fallbackCenter;

  if (!env.mapsEnabled) {
    return (
      <View className="gap-2">
        <View style={{ height }} className="overflow-hidden rounded-[14px] bg-muted">
          <MapIllustration />
        </View>
        <Coords value={value} />
        <Text variant="label" tone="secondary">
          {t('resident.mapUnavailable')}
        </Text>
      </View>
    );
  }

  return (
    <View className="gap-2">
      <View style={{ height }} className="overflow-hidden rounded-[14px] bg-muted">
        <MapView
          key={value ? 'fixed' : 'fallback'}
          provider={process.env.EXPO_OS === 'android' ? PROVIDER_GOOGLE : undefined}
          style={{ flex: 1 }}
          initialRegion={{
            latitude: center.lat,
            longitude: center.lng,
            latitudeDelta: 0.006,
            longitudeDelta: 0.006,
          }}
          region={
            value
              ? {
                  latitude: value.lat,
                  longitude: value.lng,
                  latitudeDelta: 0.006,
                  longitudeDelta: 0.006,
                }
              : undefined
          }
          onPress={(e) =>
            onChange({
              lat: e.nativeEvent.coordinate.latitude,
              lng: e.nativeEvent.coordinate.longitude,
            })
          }
          onLongPress={(e) =>
            onChange({
              lat: e.nativeEvent.coordinate.latitude,
              lng: e.nativeEvent.coordinate.longitude,
            })
          }
          showsUserLocation
          showsMyLocationButton={false}
          showsCompass
          showsScale
          loadingEnabled
          loadingIndicatorColor={colors.primary}
          toolbarEnabled={false}
          accessibilityLabel={t('resident.affectedArea')}
        >
          <Marker
            draggable
            coordinate={{ latitude: center.lat, longitude: center.lng }}
            anchor={{ x: 0.5, y: 1 }}
            onDragEnd={(e) =>
              onChange({
                lat: e.nativeEvent.coordinate.latitude,
                lng: e.nativeEvent.coordinate.longitude,
              })
            }
          >
            <AssetImage name="pin_urgent_request" width={36} height={44} />
          </Marker>
        </MapView>
      </View>
      <Coords value={value} />
      <Text variant="label" tone="secondary">
        {t('resident.dragPin')}
      </Text>
    </View>
  );
}

function Coords({ value }: { value: LatLng | null }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <Icon name="pin" size={14} color={value ? 'danger' : 'text-secondary'} />
      <Text variant="label" tone="secondary" selectable style={{ fontVariant: ['tabular-nums'] }}>
        {value
          ? t('resident.coords', { lat: value.lat.toFixed(5), lng: value.lng.toFixed(5) })
          : t('resident.noCoords')}
      </Text>
    </View>
  );
}
