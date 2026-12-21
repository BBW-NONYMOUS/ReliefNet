import { router } from 'expo-router';
import { useMemo } from 'react';
import { Linking, View } from 'react-native';

import { StatusTimeline } from '@/components/domain';
import { Button, Card, Icon, StatusBadge, Text } from '@/components/ui';
import { dialog } from '@/components/ui/dialogStore';
import { useUser } from '@/features/auth/store';
import {
  categoryLabel,
  membersLabel,
  requestTimeline,
  urgencyLabel,
} from '@/features/shared/labels';
import { t } from '@/i18n';
import { processOutbox, useOutbox } from '@/services/offlineQueue';

import type { AssistanceRequest } from '@/types/domain';

/** Full request card: badge, summary, live timeline, contact + details actions. */
export function RequestCard({
  request,
  showDetails = true,
}: {
  request: AssistanceRequest;
  showDetails?: boolean;
}) {
  const steps = requestTimeline(request);
  return (
    <Card className="gap-3" testID={`request-card-${request.code}`}>
      <View className="flex-row items-center justify-between gap-2">
        <Text variant="callout" weight="semibold" className="flex-1">
          {t('resident.requestNo', { code: request.code })}
        </Text>
        <StatusBadge status={request.status} testID={`request-status-${request.code}`} />
      </View>
      <Text variant="footnote" tone="secondary">
        {[
          categoryLabel(request.category),
          urgencyLabel(request.urgency),
          membersLabel(request.householdMembers),
        ].join(' · ')}
      </Text>
      <StatusTimeline steps={steps} testID={`timeline-${request.code}`} />
      <View className="flex-row gap-2.5">
        {request.purokPresidentMobile ? (
          <Button
            title={t('resident.contactPurokPres')}
            variant="secondary"
            size="sm"
            leadingIcon="phone"
            className="flex-1"
            onPress={() => Linking.openURL(`tel:${request.purokPresidentMobile}`)}
          />
        ) : null}
        {showDetails ? (
          <Button
            title={t('common.details')}
            variant="ghost"
            size="sm"
            className="flex-1"
            onPress={() => router.push(`/resident/requests/${request.id}`)}
          />
        ) : null}
      </View>
    </Card>
  );
}

/** "Waiting to send" block for outbox items, with Retry now. */
export function OutboxNotice() {
  const user = useUser();
  // Select the stable array and derive the user's items with useMemo: a selector
  // that returns a fresh array on every read re-renders forever under Zustand 5.
  const allItems = useOutbox((s) => s.items);
  const items = useMemo(() => allItems.filter((i) => i.userId === user?.id), [allItems, user?.id]);
  const sending = useOutbox((s) => s.sending);
  const remove = useOutbox((s) => s.remove);
  if (!items.length) return null;

  return (
    <Card variant="flat" className="gap-3" testID="outbox-notice">
      <View className="flex-row items-center gap-2.5">
        <View className="h-9 w-9 items-center justify-center rounded-full bg-card">
          <Icon name="hourglass" size={18} color="text-secondary" />
        </View>
        <View className="flex-1">
          <Text variant="body" weight="semibold">
            {t('resident.waitingToSend')}
          </Text>
          <Text variant="label" tone="secondary">
            {t('resident.waitingCount', { count: items.length })}
          </Text>
        </View>
        <Button
          title={t('resident.retryNow')}
          size="sm"
          block={false}
          variant="secondary"
          leadingIcon="refresh"
          loading={sending}
          onPress={async () => {
            const sent = await processOutbox({ force: true, retryFailed: true, userId: user?.id });
            if (sent === 0) dialog.reminder(t('resident.waitingToSend'), t('resident.waitingBody'));
          }}
          testID="outbox-retry"
        />
      </View>
      {items.map((i) => (
        <View key={i.id} className="flex-row items-center gap-2 rounded-input bg-card px-3 py-2.5">
          <View className="flex-1 gap-0.5">
            <Text variant="footnote" weight="medium" numberOfLines={2}>
              {i.summary}
            </Text>
            {i.failed ? (
              <Text variant="label" tone="danger">
                {i.failed}
              </Text>
            ) : null}
          </View>
          {i.failed ? (
            <Button
              title={t('common.remove')}
              size="sm"
              variant="ghost"
              block={false}
              onPress={() =>
                dialog.confirm({
                  title: t('dialogs.removeTitle'),
                  message: t('dialogs.removeBody'),
                  primary: {
                    label: t('common.remove'),
                    icon: 'trash',
                    destructive: true,
                    onPress: () => remove(i.id),
                  },
                  secondary: { label: t('dialogs.keepItem') },
                })
              }
            />
          ) : (
            <StatusBadge status="Waiting" />
          )}
        </View>
      ))}
    </Card>
  );
}
