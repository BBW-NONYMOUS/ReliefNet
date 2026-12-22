import { router, useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/domain';
import { AreaMap } from '@/components/domain/AreaMap';
import { AssetImage } from '@/components/illustrations/AssetImage';
import { Button, Card, ChipGroup, Icon, Skeleton, StatusBadge, Text, type IconName } from '@/components/ui';
import { useLocations, useUserPlace } from '@/features/auth/hooks';
import { useAlerts, useMyIncidents } from '@/features/resident/hooks';
import {
  buildMapPoints,
  filterPoints,
  parsePointId,
  type MapFilter,
} from '@/features/resident/mapPoints';
import { useEvacuationRoute, useLiveLocation } from '@/features/resident/useEvacuationRoute';
import { incidentIcon } from '@/features/shared/labels';
import { useT } from '@/i18n';
import { formatRelative } from '@/lib/format';
import { formatDistance, formatDuration, haversineM, type Route } from '@/services/routing';
import { colors } from '@/theme/tokens';

import type { ActiveAlert } from '@/features/resident/api';
import type { Coords } from '@/services/location';
import type { EvacuationCenter, Incident } from '@/types/domain';

/**
 * Resident Map tab: active alerts in their area, the barangay's evacuation
 * centres and their own open reports on one map. Tapping a pin opens a card
 * that leads to the incident, the report, or directions to the centre.
 */
export default function ResidentMap() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();

  const locations = useLocations();
  const { barangay } = useUserPlace();
  const alerts = useAlerts();
  const reports = useMyIncidents();

  const [location, setLocation] = useState<TrackedLocation | null>(null);
  const me: Coords | null = location?.status === 'ok' ? location.coords : null;

  const centers = useMemo(() => barangay?.evacuationCenters ?? [], [barangay]);
  const all = useMemo(
    () =>
      buildMapPoints({
        alerts: alerts.data ?? [],
        centers,
        reports: reports.data ?? [],
      }),
    [alerts.data, centers, reports.data],
  );

  const [filter, setFilter] = useState<MapFilter>('all');
  const [pickedId, setSelectedId] = useState<string | null>(null);
  const points = useMemo(() => filterPoints(all, filter), [all, filter]);
  // A pick whose pin is filtered out or has gone (alert resolved) no longer counts.
  const selectedId = pickedId && points.some((p) => p.id === pickedId) ? pickedId : null;

  const count = (kind: Exclude<MapFilter, 'all'>) => all.filter((p) => p.kind === kind).length;
  const loading = locations.isPending && alerts.isPending && reports.isPending;

  const selected = selectedId ? parsePointId(selectedId) : null;
  const selectedAlert =
    selected?.kind === 'alert' ? alerts.data?.find((a) => a.id === selected.id) : undefined;
  const selectedCenter =
    selected?.kind === 'center' ? centers.find((c) => c.id === selected.id) : undefined;
  // Walking route to a picked evacuation centre, drawn on the map (OSRM road route,
  // straight-line estimate when routing is unreachable).
  const routeQuery = useEvacuationRoute(
    me,
    selectedCenter ? { lat: selectedCenter.lat, lng: selectedCenter.lng } : null,
    'walk',
  );
  const route = selectedCenter ? (routeQuery.data ?? null) : null;
  const selectedReport =
    selected?.kind === 'report' ? reports.data?.find((r) => r.id === selected.id) : undefined;

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }} testID="map-screen">
      {/* GPS only runs while this tab is on screen; tabs stay mounted in the background. */}
      {focused ? <LocationTracker onChange={setLocation} /> : null}

      <AppHeader title={t('map.title')} onBack={null} />
      <View className="px-4 pb-3">
        <ChipGroup
          layout="scroll"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: t('map.filterAll') },
            { value: 'alert', label: t('map.filterAlerts', { count: count('alert') }), icon: 'alert' },
            { value: 'center', label: t('map.filterCenters', { count: count('center') }), icon: 'shelter' },
            { value: 'report', label: t('map.filterReports', { count: count('report') }), icon: 'doc' },
          ]}
          testID="map-filter"
        />
      </View>

      <View className="flex-1">
        {loading ? (
          <View className="flex-1 px-4 pb-4">
            <Skeleton height="100%" radius={12} />
          </View>
        ) : (
          <AreaMap
            points={points}
            selectedId={selectedId}
            onSelect={setSelectedId}
            userLocation={me}
            route={route}
            // Keep pins clear of the floating card at the bottom (200 px framing).
            insets={{ top: 0, bottom: 152 }}
            testID="area-map"
          />
        )}

        <View className="absolute bottom-4 left-4 right-4 gap-2" pointerEvents="box-none">
          {selectedAlert ? (
            <AlertCard alert={selectedAlert} onClose={() => setSelectedId(null)} />
          ) : selectedCenter ? (
            <CenterCard
              center={selectedCenter}
              me={me}
              route={route}
              routeLoading={routeQuery.isFetching}
              onClose={() => setSelectedId(null)}
            />
          ) : selectedReport ? (
            <ReportCard report={selectedReport} onClose={() => setSelectedId(null)} />
          ) : (
            <>
              <LocationNotice state={location} />
              {!loading && points.length === 0 ? <EmptyCard filter={filter} /> : <Legend />}
            </>
          )}
        </View>
      </View>
    </View>
  );
}

type TrackedLocation = ReturnType<typeof useLiveLocation>;

/** Runs the GPS watcher while mounted and reports each state change up. */
function LocationTracker({ onChange }: { onChange: (s: TrackedLocation) => void }) {
  const live = useLiveLocation();
  const key = live.status === 'ok' ? `ok:${live.coords.lat},${live.coords.lng}` : live.status;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => onChange(live), [key]);
  return null;
}

function LocationNotice({ state }: { state: TrackedLocation | null }) {
  const { t } = useT();
  if (state?.status !== 'denied') return null;
  return (
    <Card className="flex-row items-center gap-3 py-3" testID="map-location-notice">
      <Icon name="locate" size={18} color="text-secondary" />
      <Text variant="footnote" tone="secondary" className="flex-1">
        {t('map.locationOff')}
      </Text>
      <Button
        title={t('resident.enableLocation')}
        size="sm"
        block={false}
        onPress={() => (state.canAskAgain ? state.request() : Linking.openSettings())}
      />
    </Card>
  );
}

function Legend() {
  const { t } = useT();
  const dot = (color: string) => (
    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
  );
  const items: { key: string; mark: ReactNode; label: string }[] = [
    { key: 'danger', mark: dot(colors.danger), label: t('map.legendDanger') },
    { key: 'warning', mark: dot(colors.warning), label: t('map.legendWarning') },
    {
      key: 'center',
      mark: <AssetImage name="pin_relief_center" width={12} height={15} />,
      label: t('map.legendCenter'),
    },
    { key: 'report', mark: dot(colors.primary), label: t('map.legendReport') },
  ];
  return (
    <Card className="flex-row flex-wrap gap-x-4 gap-y-1.5 py-3" testID="map-legend">
      {items.map((i) => (
        <View key={i.key} className="flex-row items-center gap-1.5">
          {i.mark}
          <Text variant="label" tone="secondary">
            {i.label}
          </Text>
        </View>
      ))}
    </Card>
  );
}

function EmptyCard({ filter }: { filter: MapFilter }) {
  const { t } = useT();
  return (
    <Card className="flex-row items-center gap-3 py-3" testID="map-empty">
      <Icon name="checkCircle" size={20} color="success" />
      <Text variant="footnote" tone="secondary" className="flex-1">
        {filter === 'alert' ? t('map.emptyAlerts') : t('map.empty')}
      </Text>
    </Card>
  );
}

function PinCard({
  icon,
  tint,
  title,
  subtitle,
  badge,
  children,
  onClose,
  testID,
}: {
  icon: IconName;
  tint: string;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  children?: ReactNode;
  onClose: () => void;
  testID?: string;
}) {
  const { t } = useT();
  return (
    <Card className="gap-3" testID={testID}>
      <View className="flex-row items-start gap-3">
        <View
          className="h-11 w-11 items-center justify-center rounded-card"
          style={{ backgroundColor: tint }}
        >
          <Icon name={icon} size={22} color="inverse" />
        </View>
        <View className="flex-1 gap-0.5">
          {badge}
          <Text variant="subhead" weight="bold" numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="footnote" tone="secondary" numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          hitSlop={10}
          className="h-8 w-8 items-center justify-center rounded-full bg-muted"
        >
          <Icon name="close" size={16} color="text-secondary" />
        </Pressable>
      </View>
      {children}
    </Card>
  );
}

function AlertCard({ alert, onClose }: { alert: ActiveAlert; onClose: () => void }) {
  const { t } = useT();
  const danger = alert.severity === 'danger';
  return (
    <PinCard
      icon={incidentIcon[alert.type] ?? 'alert'}
      tint={danger ? colors.danger : colors.warning}
      title={alert.title}
      subtitle={alert.message}
      badge={
        <Text variant="label" weight="bold" tone={danger ? 'danger' : 'warning'}>
          {(danger ? t('map.legendDanger') : t('map.legendWarning')) +
            ' · ' +
            formatRelative(alert.issuedAt)}
        </Text>
      }
      onClose={onClose}
      testID="map-card-alert"
    >
      {alert.incidentId ? (
        <Button
          title={t('map.viewIncident')}
          variant="primary"
          onPress={() => router.push(`/resident/incidents/${alert.incidentId}`)}
        />
      ) : null}
    </PinCard>
  );
}

function CenterCard({
  center,
  me,
  route,
  routeLoading,
  onClose,
}: {
  center: EvacuationCenter;
  me: Coords | null;
  route: Route | null;
  routeLoading: boolean;
  onClose: () => void;
}) {
  const { t } = useT();
  const capacity = t('resident.capacity', { count: center.capacity });
  const away = route
    ? t('resident.routeSummary', {
        distance: formatDistance(route.distanceM),
        duration: formatDuration(route.durationS),
      })
    : me
      ? t('resident.away', { distance: formatDistance(haversineM(me, { lat: center.lat, lng: center.lng })) })
      : null;
  const routeNote = !me
    ? null
    : route
      ? route.source === 'road'
        ? t('resident.routeFollowsRoads')
        : t('resident.routeStraightLine')
      : routeLoading
        ? t('resident.routeLoading')
        : null;
  return (
    <PinCard
      icon="shelter"
      tint={colors.cta}
      title={center.name}
      subtitle={center.address}
      badge={
        <Text variant="label" weight="bold" tone="secondary">
          {away ? `${away} · ${capacity}` : capacity}
        </Text>
      }
      onClose={onClose}
      testID="map-card-center"
    >
      {routeNote ? (
        <Text variant="label" tone="secondary" testID="map-route-note">
          {routeNote}
        </Text>
      ) : null}
      <Button
        title={t('map.getDirections')}
        variant="primary"
        leadingIcon="navigation"
        onPress={() =>
          router.push({ pathname: '/resident/evacuation', params: { centerId: center.id } })
        }
      />
    </PinCard>
  );
}

function ReportCard({ report, onClose }: { report: Incident; onClose: () => void }) {
  const { t } = useT();
  return (
    <PinCard
      icon={incidentIcon[report.type] ?? 'alert'}
      tint={colors.primary}
      title={report.title}
      subtitle={report.location.label || undefined}
      badge={
        <View className="flex-row items-center gap-2">
          <StatusBadge status={report.status} />
          <Text variant="label" tone="secondary">
            {formatRelative(report.createdAt)}
          </Text>
        </View>
      }
      onClose={onClose}
      testID="map-card-report"
    >
      <Button
        title={t('map.viewReport')}
        variant="secondary"
        onPress={() => router.push(`/resident/incidents/${report.id}`)}
      />
    </PinCard>
  );
}
