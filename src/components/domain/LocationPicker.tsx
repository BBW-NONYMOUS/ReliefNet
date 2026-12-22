import { Camera, Map, Marker, type PressEvent } from '@maplibre/maplibre-react-native';
import { View, type NativeSyntheticEvent } from 'react-native';

import { AssetImage } from '@/components/illustrations/AssetImage';
import { Icon, Text } from '@/components/ui';
import { t } from '@/i18n';

import { MAP_STYLE_URL, toLngLat } from './openFreeMap';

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

/** OpenFreeMap preview with a pin; tap or long-press the map to move it. */
export function LocationPicker({
  value,
  fallbackCenter,
  onChange,
  height = 160,
}: LocationPickerProps) {
  const center = value ?? fallbackCenter;
  const pick = (e: NativeSyntheticEvent<PressEvent>) => {
    const [lng, lat] = e.nativeEvent.lngLat;
    onChange({ lat, lng });
  };

  return (
    <View className="gap-2">
      <View style={{ height }} className="overflow-hidden rounded-[14px] bg-muted">
        <Map
          style={{ flex: 1 }}
          mapStyle={MAP_STYLE_URL}
          logo={false}
          compass
          onPress={pick}
          onLongPress={pick}
          accessibilityLabel={t('resident.affectedArea')}
        >
          <Camera center={toLngLat(center)} zoom={16} duration={300} />
          <Marker id="picked" lngLat={toLngLat(center)} anchor="bottom">
            <AssetImage name="pin_urgent_request" width={36} height={44} />
          </Marker>
        </Map>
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
