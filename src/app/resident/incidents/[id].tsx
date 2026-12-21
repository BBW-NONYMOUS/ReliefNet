import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { AppHeader } from '@/components/domain';
import { PhotoCarousel } from '@/components/domain/PhotoCarousel';
import {
  Button,
  Card,
  EmptyState,
  KeyValue,
  ListItem,
  QueryView,
  Screen,
  SectionHeader,
  Skeleton,
  StatusBadge,
  Text,
} from '@/components/ui';
import { useIncident } from '@/features/resident/hooks';
import {
  categoryIcon,
  categoryShort,
  incidentTypeLabel,
  membersLabel,
  urgencyLabel,
} from '@/features/shared/labels';
import { useT } from '@/i18n';
import { formatDateTime } from '@/lib/format';

export default function IncidentDetail() {
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const incident = useIncident(id);

  return (
    <Screen
      header={
        <AppHeader
          title={incident.data ? t('resident.incidentNo', { code: incident.data.code }) : ''}
        />
      }
      footer={
        incident.data ? (
          <Button
            title={t('resident.requestForIncident')}
            leadingIcon="heart"
            onPress={() =>
              router.push({ pathname: '/resident/request', params: { incidentId: id } })
            }
            testID="incident-request-cta"
          />
        ) : undefined
      }
      refreshing={incident.isRefetching}
      onRefresh={() => incident.refetch()}
      contentClassName="gap-4"
      testID="incident-detail"
    >
      <QueryView
        query={incident}
        loading={
          <View className="gap-4">
            <Skeleton height={210} radius={16} />
            <Skeleton width="70%" height={22} />
            <Skeleton height={150} radius={22} />
          </View>
        }
      >
        {(i) => (
          <>
            <PhotoCarousel photos={i.photos} />
            <View className="flex-row items-start justify-between gap-3">
              <Text variant="title3" weight="bold" className="flex-1" accessibilityRole="header">
                {i.title}
              </Text>
              <StatusBadge status={i.status} />
            </View>
            <Card className="gap-2">
              <KeyValue label={t('resident.type')} value={incidentTypeLabel(i.type)} />
              <KeyValue
                label={t('resident.location')}
                value={[i.location.label, i.purokName].filter(Boolean).join(', ')}
              />
              <KeyValue
                label={t('resident.householdsAffected')}
                value={String(i.householdsAffected)}
              />
              <KeyValue
                label={t('resident.reportedBy')}
                value={`${i.reportedBy || t('resident.aResident')} · ${formatDateTime(i.createdAt)}`}
              />
              <KeyValue
                label={t('resident.verifiedBy')}
                value={i.verifiedBy ?? t('resident.notYetVerified')}
                tone={i.verifiedBy ? 'success' : 'secondary'}
              />
            </Card>
            <SectionHeader title={t('resident.description')} />
            <Text variant="body" tone="secondary" selectable>
              {i.description}
            </Text>
            {i.timeline?.length ? (
              <>
                <SectionHeader title={t('resident.statusTimeline')} />
                <Card className="gap-3" testID="incident-timeline">
                  {i.timeline.map((entry, index) => (
                    <View key={`${entry.status}-${entry.at ?? index}`} className="gap-0.5">
                      <Text variant="body" weight="semibold">
                        {entry.label}
                      </Text>
                      <Text variant="caption" tone="secondary">
                        {[
                          entry.at ? formatDateTime(entry.at) : null,
                          entry.by ? t('resident.statusBy', { who: entry.by }) : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </Text>
                      {entry.note ? (
                        <Text variant="caption" tone="secondary" selectable>
                          {entry.note}
                        </Text>
                      ) : null}
                    </View>
                  ))}
                </Card>
              </>
            ) : null}
            <SectionHeader title={t('resident.linkedRequests')} />
            {i.linkedRequests.length ? (
              i.linkedRequests.map((r) => (
                <ListItem
                  key={r.id}
                  icon={categoryIcon[r.category]}
                  title={`#${r.code} · ${categoryShort(r.category)}${r.mine ? ` · ${t('resident.yours')}` : ''}`}
                  subtitle={`${membersLabel(r.householdMembers)} · ${urgencyLabel(r.urgency)}`}
                  status={r.status}
                  onPress={r.mine ? () => router.push(`/resident/requests/${r.id}`) : undefined}
                />
              ))
            ) : (
              <EmptyState
                compact
                icon="heart"
                tone="muted"
                title={t('resident.noLinkedRequests')}
              />
            )}
          </>
        )}
      </QueryView>
    </Screen>
  );
}
