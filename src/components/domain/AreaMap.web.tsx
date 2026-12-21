import { View } from 'react-native';

import { MapIllustration } from '@/components/illustrations';
import { Text } from '@/components/ui';
import { t } from '@/i18n';

import type { AreaMapProps } from './AreaMap';

export type { AreaMapProps, MapPoint, MapPointKind } from './AreaMap';

/** react-native-maps has no web build; the list under the map still works. */
export function AreaMap({ testID }: AreaMapProps) {
  return (
    <View className="flex-1 gap-2 px-4" testID={testID}>
      <View className="flex-1 overflow-hidden rounded-card bg-muted">
        <MapIllustration />
      </View>
      <Text variant="label" tone="secondary">
        {t('map.webUnavailable')}
      </Text>
    </View>
  );
}
