import { router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Card, ChipGroup, Icon, StatusBadge, Text, type IconName } from '@/components/ui';
import { useUserPlace } from '@/features/auth/hooks';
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
 * Everything the resident area map shows: active alerts, the barangay's
 * evacuation centres and the resident's own reports, plus the pin they tapped.
 * A pick whose pin is filtered out or has gone (alert resolved) no longer counts
 * as selected.
 */
export function useAreaMap(me: Coords | null) {
  const { barangay } = useUserPlace();
  const alerts = useAlerts();
  const reports = useMyIncidents();

  const centers = useMemo(() => barangay?.evacuationCenters ?? [], [barangay]);
  const all = useMemo(
    () => buildMapPoints({ alerts: alerts.data ?? [], centers, reports: reports.data ?? [] }),
    [alerts.data, centers, reports.data],
  );
  const [filter, setFilter] = useState<MapFilter>('all');
  const points = useMemo(() => filterPoints(all, filter), [all, filter]);
  const count = (kind: Exclude<MapFilter, 'all'>) => all.filter((p) => p.kind === kind).length;

  const [pickedId, setSelectedId] = useState<string | null>(null);
  const selectedId = pickedId && points.some((p) => p.id === pickedId) ? pickedId : null;

  const selected = selectedId ? parsePointId(selectedId) : null;
  const selection =
    selected?.kind === 'alert'
      ? { kind: 'alert' as const, alert: alerts.data?.find((a) => a.id === selected.id) }
      : selected?.kind === 'center'
        ? { kind: 'center' as const, center: centers.find((c) => c.id === selected.id) }
        : selected?.kind === 'report'
          ? { kind: 'report' as const, report: reports.data?.find((r) => r.id === selected.id) }
          : null;

  // Walking route to a picked evacuation centre (OSRM road route, straight-line
  // estimate when routing is unreachable).
  const center = selection?.kind === 'center' ? selection.center : undefined;
  const routeQuery = useEvacuationRoute(
    me,
    center ? { lat: center.lat, lng: center.lng } : null,
    'walk',
  );
  const route = center ? (routeQuery.data ?? null) : null;

  return {
    points,
    filter,
    setFilter,
    counts: { alert: count('alert'), center: count('center'), report: count('report') },
    selectedId,
    setSelectedId,
    selection,
    route,
    routeLoading: Boolean(center) && routeQuery.isFetching,
  };
}

/** Chips that narrow the map to alerts, evacuation centres or the resident's own reports. */
export function MapFilterChips({
  area,
}: {
  area: Pick<ReturnType<typeof useAreaMap>, 'filter' | 'setFilter' | 'counts'>;
}) {
  const { t } = useT();
  const { filter, setFilter, counts } = area;
  return (
    <ChipGroup
      layout="scroll"
      value={filter}
      onChange={setFilter}
      options={[
        { value: 'all', label: t('map.filterAll') },
        {
          value: 'alert',
          label: t('map.filterAlerts', { count: counts.alert }),
          icon: 'alert',
        },
        {
          value: 'center',
          label: t('map.filterCenters', { count: counts.center }),
          icon: 'shelter',
        },
        {
          value: 'report',
          label: t('map.filterReports', { count: counts.report }),
          icon: 'doc',
        },
      ]}
      testID="map-filter"
    />
  );
}

export type AreaMapSelection = ReturnType<typeof useAreaMap>['selection'];

/** Card for the pin the resident tapped, or nothing. */
export function SelectedPinCard({
  selection,
  me,
  route,
  routeLoading,
  onClose,
}: {
  selection: AreaMapSelection;
  me: Coords | null;
  route: Route | null;
  routeLoading: boolean;
  onClose: () => void;
}) {
  if (selection?.kind === 'alert' && selection.alert)
    return <AlertCard alert={selection.alert} onClose={onClose} />;
  if (selection?.kind === 'center' && selection.center)
    return (
      <CenterCard
        center={selection.center}
        me={me}
        route={route}
        routeLoading={routeLoading}
        onClose={onClose}
      />
    );
  if (selection?.kind === 'report' && selection.report)
    return <ReportCard report={selection.report} onClose={onClose} />;
  return null;
}

export type TrackedLocation = ReturnType<typeof useLiveLocation>;

/**
 * Runs the GPS watcher while mounted and reports each state change up. Only
 * watches when permission is already granted; it never prompts on its own.
 */
export function LocationTracker({ onChange }: { onChange: (s: TrackedLocation) => void }) {
  const live = useLiveLocation();
  const key = live.status === 'ok' ? `ok:${live.coords.lat},${live.coords.lng}` : live.status;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => onChange(live), [key]);
  return null;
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
      ? t('resident.away', {
          distance: formatDistance(haversineM(me, { lat: center.lat, lng: center.lng })),
        })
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
