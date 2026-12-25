import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, View } from 'react-native';

import { AppHeader } from '@/components/domain';
import { EvacuationMap } from '@/components/domain/EvacuationMap';
import {
  Button,
  Card,
  Icon,
  QueryView,
  Screen,
  SegmentedControl,
  Skeleton,
  Text,
} from '@/components/ui';
import { useLocations, useUserPlace } from '@/features/auth/hooks';
import { useEvacuationRoute, useLiveLocation } from '@/features/resident/useEvacuationRoute';
import { useT } from '@/i18n';
import { cn } from '@/lib/cn';
import { env } from '@/lib/env';
import { formatPhMobile } from '@/lib/phone';
import type { Coords } from '@/services/location';
import { formatDistance, formatDuration, haversineM, type TravelMode } from '@/services/routing';
import type { EvacuationCenter } from '@/types/domain';

/** Hand off to the platform maps app for turn-by-turn guidance. */
function openDirections(lat: number, lng: number, name: string, mode: TravelMode) {
  const label = encodeURIComponent(name);
  const flag = mode === 'walk' ? 'w' : 'd';
  const url =
    process.env.EXPO_OS === 'ios'
      ? `http://maps.apple.com/?daddr=${lat},${lng}&q=${label}&dirflg=${flag}`
      : `google.navigation:q=${lat},${lng}&mode=${flag}`;
  const web = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=${mode === 'walk' ? 'walking' : 'driving'}`;
  Linking.openURL(url).catch(() => Linking.openURL(web));
}

export default function Evacuation() {
  const { t } = useT();
  const locations = useLocations();
  const { barangay } = useUserPlace();
  const hotline = barangay?.hotline ?? env.barangayHotline;
  const centers = useMemo(() => barangay?.evacuationCenters ?? [], [barangay]);

  const live = useLiveLocation();
  const me: Coords | null = live.status === 'ok' ? live.coords : null;

  // Nearest first once we know where the resident is.
  const sorted = useMemo(() => {
    if (!me) return centers;
    return [...centers]
      .map((c) => ({ c, d: haversineM(me, { lat: c.lat, lng: c.lng }) }))
      .sort((a, b) => a.d - b.d)
      .map((x) => x.c);
  }, [centers, me]);

  const [mode, setMode] = useState<TravelMode>('walk');
  // The Report screen's map opens this screen with the centre the resident tapped.
  const params = useLocalSearchParams<{ centerId?: string }>();
  const [pickedId, setPickedId] = useState<string | null>(
    typeof params.centerId === 'string' && params.centerId ? params.centerId : null,
  );
  // Default to the nearest centre until the resident picks one themselves.
  const picked = pickedId && sorted.some((c) => c.id === pickedId) ? pickedId : null;
  const selectedId = picked ?? sorted[0]?.id ?? null;

  const selected = sorted.find((c) => c.id === selectedId) ?? null;
  const route = useEvacuationRoute(
    me,
    selected ? { lat: selected.lat, lng: selected.lng } : null,
    mode,
  );

  const select = (id: string) => {
    setPickedId(id);
  };

  return (
    <Screen
      header={<AppHeader title={t('resident.evacuationTitle')} />}
      footer={
        <Button
          title={t('resident.callHotline')}
          variant="danger"
          leadingIcon="phone"
          onPress={() => Linking.openURL(`tel:${hotline}`)}
          accessibilityHint={formatPhMobile(hotline)}
        />
      }
      testID="evacuation-screen"
    >
      <Text variant="body" tone="secondary">
        {t('resident.evacuationIntro')}
      </Text>

      <QueryView
        query={locations}
        loading={
          <View className="gap-4">
            <Skeleton height={280} radius={12} />
            <Skeleton height={120} radius={12} />
          </View>
        }
        isEmpty={() => centers.length === 0}
        empty={{
          icon: 'shelter',
          tone: 'muted',
          title: t('resident.noCentersTitle'),
          body: t('resident.noCentersBody'),
        }}
      >
        {() => (
          <>
            <EvacuationMap
              centers={sorted}
              selectedId={selectedId}
              onSelect={select}
              userLocation={me}
              route={route.data ?? null}
              testID="evacuation-map"
            />

{/* CTF condition for the connected user */}

            <LocationNotice state={live} />

            {selected ? (
              <Card className="gap-3" testID="route-card">
                <View className="flex-row items-start gap-3">
                  <View className="h-11 w-11 items-center justify-center rounded-card bg-primary-light">
                    <Icon name="shelter" size={22} color="primary" />
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text variant="subhead" weight="bold">
                      {selected.name}
                    </Text>
                    <Text variant="footnote" tone="secondary" selectable>
                      {selected.address}
                    </Text>
                  </View>
                </View>

                <SegmentedControl
                  segments={[
                    { value: 'walk', label: t('resident.walk') },
                    { value: 'drive', label: t('resident.drive') },
                  ]}
                  value={mode}
                  onChange={setMode}
                  testID="route-mode"
                />

                <RouteSummary
                  me={me}
                  loading={route.isPending && Boolean(me)}
                  distanceM={route.data?.distanceM}
                  durationS={route.data?.durationS}
                  source={route.data?.source}
                />

                <Button
                  title={t('resident.openInMaps')}
                  variant="primary"
                  leadingIcon="navigation"
                  onPress={() => openDirections(selected.lat, selected.lng, selected.name, mode)}
                  testID="route-open-maps"
                />
              </Card>
            ) : null}

            <View className="gap-2.5">
              {sorted.map((c, i) => (
                <CenterRow
                  key={c.id}
                  center={c}
                  nearest={Boolean(me) && i === 0}
                  selected={c.id === selectedId}
                  distanceM={me ? haversineM(me, { lat: c.lat, lng: c.lng }) : null}
                  onPress={() => select(c.id)}
                />
              ))}
            </View>
          </>
        )}
      </QueryView>
    </Screen>
  );
}

function LocationNotice({ state }: { state: ReturnType<typeof useLiveLocation> }) {
  const { t } = useT();
  if (state.status === 'ok') return null;

  if (state.status === 'denied') {
    return (
      <Card variant="flat" className="flex-row items-center gap-3">
        <Icon name="locate" size={18} color="text-secondary" />
        <Text variant="footnote" tone="secondary" className="flex-1">
          {state.canAskAgain ? t('resident.locationForRoute') : t('resident.locationOff')}
        </Text>
        <Button
          title={t('resident.enableLocation')}
          size="sm"
          block={false}
          onPress={() => (state.canAskAgain ? state.request() : Linking.openSettings())}
          testID="route-enable-location"
        />
      </Card>
    );
  }

  return (
    <View className="flex-row items-center gap-2 px-1">
      {state.status === 'unavailable' ? (
        <Icon name="info" size={16} color="text-secondary" />
      ) : (
        <ActivityIndicator size="small" />
      )}
      <Text variant="label" tone="secondary" className="flex-1">
        {state.status === 'unavailable'
          ? t('resident.locationUnavailable')
          : t('resident.locationLocating')}
      </Text>
    </View>
  );
}

function RouteSummary({
  me,
  loading,
  distanceM,
  durationS,
  source,
}: {
  me: Coords | null;
  loading: boolean;
  distanceM?: number;
  durationS?: number;
  source?: 'road' | 'straight';
}) {
  const { t } = useT();
  if (!me) return null;
  if (loading || distanceM == null || durationS == null) {
    return (
      <View className="flex-row items-center gap-2">
        <ActivityIndicator size="small" />
        <Text variant="footnote" tone="secondary">
          {t('resident.routeLoading')}
        </Text>
      </View>
    );
  }
  return (
    <View className="gap-1">
      <Text variant="headline" weight="bold" testID="route-summary">
        {t('resident.routeSummary', {
          distance: formatDistance(distanceM),
          duration: formatDuration(durationS),
        })}
      </Text>
      <Text variant="label" tone={source === 'road' ? 'secondary' : 'warning'}>
        {source === 'road' ? t('resident.routeFollowsRoads') : t('resident.routeStraightLine')}
      </Text>
    </View>
  );
}

function CenterRow({
  center,
  nearest,
  selected,
  distanceM,
  onPress,
}: {
  center: EvacuationCenter;
  nearest: boolean;
  selected: boolean;
  distanceM: number | null;
  onPress: () => void;
}) {
  const { t } = useT();
  const away = distanceM != null ? t('resident.away', { distance: formatDistance(distanceM) }) : '';
  const capacity = t('resident.capacity', { count: center.capacity });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={away ? `${center.name}, ${away}` : center.name}
      onPress={onPress}
      className={cn(
        'min-h-16 flex-row items-center gap-3 rounded-card bg-card px-3.5 py-3',
        selected ? 'border-[1.5px] border-primary bg-[#F7FAFE]' : 'border border-border',
      )}
      testID={`center-${center.id}`}
    >
      <View
        className={cn(
          'h-11 w-11 items-center justify-center rounded-card',
          selected ? 'bg-primary' : 'bg-primary-light',
        )}
      >
        <Icon name="shelter" size={22} color={selected ? 'inverse' : 'primary'} />
      </View>
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center gap-2">
          <Text variant="body" weight="bold" className="shrink" numberOfLines={1}>
            {center.name}
          </Text>
          {nearest ? (
            <View className="flex-row items-center gap-1 rounded-pill bg-success-light px-2 py-0.5">
              <Icon name="navigation" size={12} color="success-ink" strokeWidth={2.4} />
              <Text variant="label" weight="semibold" tone="success">
                {t('resident.nearest')}
              </Text>
            </View>
          ) : null}
        </View>
        <Text variant="footnote" tone="secondary" numberOfLines={1}>
          {center.address}
        </Text>
        <Text variant="label" weight="semibold" className="text-text">
          {away ? `${away} · ${capacity}` : capacity}
        </Text>
      </View>
      <Icon
        name={selected ? 'checkCircle' : 'chevronRight'}
        size={20}
        color={selected ? 'primary' : 'border-strong'}
      />
    </Pressable>
  );
}
