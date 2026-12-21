import { View } from 'react-native';

import { MapIllustration } from '@/components/illustrations';
import { Text } from '@/components/ui';
import { t } from '@/i18n';

import type { EvacuationMapProps } from './EvacuationMap';

/** react-native-maps has no web build; the list below the map still routes via the Maps link. */
export function EvacuationMap({ height = 280, testID }: EvacuationMapProps) {
  return (
    <View className="gap-2" testID={testID}>
      <View style={{ height }} className="overflow-hidden rounded-card bg-muted">
        <MapIllustration />
      </View>
      <Text variant="label" tone="secondary">
        {t('resident.mapWebUnavailable')}
      </Text>
    </View>
  );
}
