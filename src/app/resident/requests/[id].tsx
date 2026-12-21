import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AppHeader } from '@/components/domain';
import {
  Button,
  Card,
  CountField,
  Icon,
  KeyValue,
  ListItem,
  QueryView,
  Screen,
  SectionHeader,
  Sheet,
  Skeleton,
  Text,
  TextField,
  dialog,
  toast,
} from '@/components/ui';
import { RequestCard } from '@/features/resident/components';
import { useRequest, useRequestActions } from '@/features/resident/hooks';
import { membersLabel } from '@/features/shared/labels';
import { useT } from '@/i18n';
import { formatDateTime } from '@/lib/format';
import { ApiError } from '@/services/api';

import type { AssistanceRequest } from '@/types/domain';

export default function RequestDetail() {
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const request = useRequest(id);
  const actions = useRequestActions(id);
  const [editing, setEditing] = useState(false);

  const fail = (e: unknown) =>
    dialog.error(t('common.errorTitle'), e instanceof ApiError ? e.message : t('common.errorBody'));

  const confirmCancel = () =>
    dialog.confirm({
      title: t('requestEdit.cancelTitle'),
      message: t('requestEdit.cancelBody'),
      primary: {
        label: t('requestEdit.cancelConfirm'),
        destructive: true,
        onPress: () =>
          actions.cancel
            .mutateAsync()
            .then(() => toast.success(t('requestEdit.cancelled')))
            .catch(fail),
      },
      secondary: { label: t('common.back') },
    });

  return (
    <Screen
      header={
        <AppHeader
          title={request.data ? t('resident.requestDetail', { code: request.data.code }) : ''}
        />
      }
      refreshing={request.isRefetching}
      onRefresh={() => request.refetch()}
      testID="request-detail"
    >
      <QueryView
        query={request}
        loading={
          <View className="gap-4">
            <Skeleton height={320} radius={22} />
            <Skeleton height={100} radius={22} />
          </View>
        }
      >
        {(r) => (
          <>
            {r.status === 'NeedsInfo' && r.infoRequest ? (
              <Card
                className="gap-2 border border-warning bg-warning-light"
                testID="request-info-request"
              >
                <View className="flex-row items-center gap-2">
                  <Icon name="info" size={20} color="warning" />
                  <Text
                    variant="callout"
                    weight="semibold"
                    className="flex-1"
                    accessibilityRole="header"
                  >
                    {t('requestEdit.infoTitle')}
                  </Text>
                </View>
                <Text variant="body" selectable>
                  {r.infoRequest}
                </Text>
                <Button
                  title={t('requestEdit.answer')}
                  size="sm"
                  leadingIcon="pen"
                  onPress={() => setEditing(true)}
                  testID="request-answer"
                />
              </Card>
            ) : null}
            <RequestCard request={r} showDetails={false} />
            <Card className="gap-2">
              <KeyValue label={t('resident.submitted')} value={formatDateTime(r.createdAt)} />
              <KeyValue
                label={t('resident.householdMembers')}
                value={membersLabel(r.householdMembers)}
              />
              <KeyValue
                label={t('resident.vulnerableMembers')}
                value={String(r.vulnerableMembers)}
              />
              {r.rejectionReason ? (
                <KeyValue label={t('status.Rejected')} value={r.rejectionReason} tone="danger" />
              ) : null}
            </Card>
            {r.details ? (
              <>
                <SectionHeader title={t('resident.additionalDetails')} />
                <Text variant="body" tone="secondary" selectable>
                  {r.details}
                </Text>
              </>
            ) : null}
            {r.incidentId ? (
              <>
                <SectionHeader title={t('resident.linkedIncident')} />
                <ListItem
                  icon="alert"
                  iconTint="danger"
                  title={t('resident.viewDetails')}
                  onPress={() => router.push(`/resident/incidents/${r.incidentId}`)}
                />
              </>
            ) : null}
            {r.canEdit && r.status !== 'NeedsInfo' ? (
              <Button
                title={t('requestEdit.edit')}
                variant="secondary"
                leadingIcon="pen"
                onPress={() => setEditing(true)}
                testID="request-edit"
              />
            ) : null}
            {r.canCancel ? (
              <Button
                title={t('requestEdit.cancel')}
                variant="ghost"
                leadingIcon="xCircle"
                loading={actions.cancel.isPending}
                onPress={confirmCancel}
                testID="request-cancel"
              />
            ) : null}
            <EditSheet
              request={r}
              visible={editing}
              saving={actions.update.isPending}
              onClose={() => setEditing(false)}
              onSave={(changes) =>
                actions.update
                  .mutateAsync(changes)
                  .then(() => {
                    setEditing(false);
                    toast.success(t('requestEdit.saved'));
                  })
                  .catch(fail)
              }
            />
          </>
        )}
      </QueryView>
    </Screen>
  );
}

function EditSheet({
  request,
  visible,
  saving,
  onClose,
  onSave,
}: {
  request: AssistanceRequest;
  visible: boolean;
  saving: boolean;
  onClose: () => void;
  onSave: (changes: {
    householdMembers: number;
    vulnerableMembers: number;
    details: string;
  }) => void;
}) {
  const { t } = useT();
  const [members, setMembers] = useState(request.householdMembers);
  const [vulnerable, setVulnerable] = useState(request.vulnerableMembers);
  const [details, setDetails] = useState(request.details);
  const invalid = vulnerable > members;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('requestEdit.sheetTitle')}
      tall
      footer={
        <Button
          title={t('requestEdit.save')}
          loading={saving}
          disabled={invalid}
          onPress={() =>
            onSave({
              householdMembers: members,
              vulnerableMembers: vulnerable,
              details: details.trim(),
            })
          }
          testID="request-save"
        />
      }
      testID="request-edit-sheet"
    >
      <View className="gap-4">
        <CountField
          label={t('resident.householdMembers')}
          value={members}
          min={1}
          max={50}
          onChange={setMembers}
          testID="edit-members"
        />
        <CountField
          label={t('resident.vulnerableMembers')}
          value={vulnerable}
          min={0}
          max={members}
          onChange={setVulnerable}
          testID="edit-vulnerable"
        />
        <TextField
          label={t('requestEdit.detailsLabel')}
          value={details}
          onChangeText={setDetails}
          multiline
          maxLength={1000}
          testID="edit-details"
        />
        {request.status === 'NeedsInfo' ? (
          <Text variant="label" tone="secondary">
            {t('requestEdit.answerHint')}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}
