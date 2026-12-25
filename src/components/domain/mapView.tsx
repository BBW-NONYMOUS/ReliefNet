import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { Text } from '@/components/ui';
import { useT } from '@/i18n';
import { zustandStorage } from '@/services/storage';

export type MapView = 'normal' | '3d';

/**
 * Camera tilt per view. The OpenFreeMap style already extrudes buildings from
 * zoom 14, so tilting is all 3D needs; the style never reloads and the route
 * and pins stay on the map when switching.
 */
export const MAP_PITCH: Record<MapView, number> = { normal: 0, '3d': 55 };

interface MapViewState {
  view: MapView;
  setView: (view: MapView) => void;
}

/** The chosen view, shared by every map and remembered between launches. */
export const useMapViewStore = create<MapViewState>()(
  persist(
    (set) => ({
      view: 'normal',
      setView: (view) => set({ view }),
    }),
    { name: 'map.view', storage: createJSONStorage(() => zustandStorage) },
  ),
);

/** Floating "Normal | 3D" switch; the parent positions it over the map. */
export function MapViewToggle({ style }: { style?: StyleProp<ViewStyle> }) {
  const { t } = useT();
  const view = useMapViewStore((s) => s.view);
  const setView = useMapViewStore((s) => s.setView);
  const options: { value: MapView; label: string }[] = [
    { value: 'normal', label: t('map.viewNormal') },
    { value: '3d', label: t('map.view3d') },
  ];
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('map.viewLabel')}
      className="absolute h-11 flex-row rounded-full bg-card p-1"
      style={[{ boxShadow: '0 4px 12px rgba(18, 24, 38, 0.18)' }, style]}
    >
      {options.map((o) => {
        const active = o.value === view;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            accessibilityState={{ checked: active }}
            onPress={() => setView(o.value)}
            hitSlop={{ top: 4, bottom: 4 }}
            className={`items-center justify-center rounded-full px-3 ${active ? 'bg-primary' : ''}`}
            testID={`map-view-${o.value}`}
          >
            <Text variant="label" weight="bold" tone={active ? 'inverse' : 'secondary'}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
