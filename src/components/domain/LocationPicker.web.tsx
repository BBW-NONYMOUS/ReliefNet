import { View } from 'react-native';

import { MapIllustration } from '@/components/illustrations';
import { Text } from '@/components/ui';
import { t } from '@/i18n';

import type { LocationPickerProps } from './LocationPicker';

/** react-native-maps has no web build; show the illustrated map and coordinates. */
export function LocationPicker({ value, height = 160 }: LocationPickerProps) {
  return (
    <View className="gap-2">
      <View style={{ height }} className="overflow-hidden rounded-[14px] bg-muted">
        <MapIllustration />
      </View>
      <Text variant="label" tone="secondary">
        {value
          ? t('resident.coords', { lat: value.lat.toFixed(5), lng: value.lng.toFixed(5) })
          : t('resident.noCoords')}
      </Text>
    </View>
  );
}
