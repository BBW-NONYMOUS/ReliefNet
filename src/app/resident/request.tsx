import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Linking, View } from 'react-native';

import { AppHeader } from '@/components/domain';
import {
  Button,
  ChipGroup,
  ControlledTextField,
  CountField,
  FieldLabel,
  OptionCard,
  Screen,
  SelectField,
  FeedbackDialog,
  Text,
  toast,
} from '@/components/ui';
import { dialog } from '@/components/ui/dialogStore';
import { useUserPlace } from '@/features/auth/hooks';
import { useUser } from '@/features/auth/store';
import { useResidentDrafts } from '@/features/resident/drafts';
import { useIncident, useMyIncidents, useSubmitRequest } from '@/features/resident/hooks';
import { requestSchema, type RequestForm } from '@/features/resident/schemas';
import {
  categoryHint,
  categoryIcon,
  categoryLabel,
  incidentTypeLabel,
  urgencyLabel,
} from '@/features/shared/labels';
import { useLeaveGuard } from '@/features/shared/useLeaveGuard';
import { useT } from '@/i18n';
import { env } from '@/lib/env';
import { formatPhMobile } from '@/lib/phone';
import { ApiError, applyFieldErrors } from '@/services/api';
import { REQUEST_CATEGORIES, URGENCIES } from '@/types/domain';

const NONE = '__none__';

export default function RequestAssistance() {
  const { t } = useT();
  const user = useUser();
  const { barangay } = useUserPlace();
  const { incidentId: linkedParam } = useLocalSearchParams<{ incidentId?: string }>();
  const draft = useResidentDrafts((s) => s.request);
  const saveDraft = useResidentDrafts((s) => s.saveRequest);
  const clearDraft = useResidentDrafts((s) => s.clearRequest);
  const submit = useSubmitRequest();
  const myIncidents = useMyIncidents();
  const linked = useIncident(linkedParam ?? '');
  const [lifeSheet, setLifeSheet] = useState(false);
  const hotline = barangay?.hotline ?? env.barangayHotline;

  const { control, handleSubmit, setError } = useForm<RequestForm>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      category: draft?.category,
      urgency: draft?.urgency ?? 'normal',
      householdMembers: draft?.householdMembers ?? user?.householdMembers ?? 1,
      vulnerableMembers: draft?.vulnerableMembers ?? user?.vulnerableMembers ?? 0,
      details: draft?.details ?? '',
      incidentId: linkedParam ?? draft?.incidentId ?? null,
    },
  });

  const values = useWatch({ control });
  useEffect(() => {
    saveDraft(values as Partial<RequestForm>);
  }, [values, saveDraft]);
  useLeaveGuard({
    kind: 'draft',
    when:
      Boolean(values.category || values.details?.trim()) && !submit.isPending && !submit.isSuccess,
  });

  const incidentOptions = useMemo(() => {
    const list = [...(myIncidents.data ?? [])];
    if (linked.data && !list.some((i) => i.id === linked.data.id)) list.unshift(linked.data);
    return [
      { value: NONE, label: t('resident.noIncidentLink') },
      ...list.map((i) => ({
        value: i.id,
        label: `#${i.code} · ${incidentTypeLabel(i.type)}, ${i.location.label}`,
        description: i.title,
      })),
    ];
  }, [myIncidents.data, linked.data, t]);

  const onSubmit = handleSubmit((form) => {
    // eslint-disable-next-line react-hooks/purity -- runs on submit, not during render
    const clientRef = `req_${user?.id}_${Date.now()}`;
    submit.mutate(
      { ...form, details: form.details.trim(), clientRef },
      {
        onSuccess: (outcome) => {
          clearDraft();
          if (outcome === 'queued')
            dialog.reminder(t('resident.savedOffline'), t('resident.waitingBody'));
          else toast.success(t('resident.requestSent'));
          router.dismissTo({ pathname: '/resident/requests', params: { tab: 'assistance' } });
        },
        onError: (e) => {
          if (!applyFieldErrors(e, setError)) {
            dialog.error(t('common.errorTitle'), e instanceof ApiError ? e.message : undefined);
          }
        },
      },
    );
  });

  return (
    <Screen
      header={<AppHeader title={t('resident.requestTitle')} />}
      footer={
        <Button
          title={t('resident.submitRequest')}
          variant={values.urgency === 'life_threatening' ? 'danger' : 'primary'}
          loading={submit.isPending}
          onPress={onSubmit}
          testID="request-submit"
        />
      }
      testID="request-screen"
    >
      <Controller
        control={control}
        name="category"
        render={({ field, fieldState }) => (
          <View className="gap-2" accessibilityRole="radiogroup">
            <FieldLabel>{t('resident.whatNeed')}</FieldLabel>
            {REQUEST_CATEGORIES.map((c) => (
              <OptionCard
                key={c}
                icon={categoryIcon[c]}
                title={categoryLabel(c)}
                subtitle={categoryHint(c)}
                selected={field.value === c}
                onPress={() => field.onChange(c)}
                testID={`request-category-${c}`}
              />
            ))}
            {fieldState.error ? (
              <Text variant="label" tone="danger">
                {fieldState.error.message}
              </Text>
            ) : null}
          </View>
        )}
      />

      <Controller
        control={control}
        name="urgency"
        render={({ field }) => (
          <ChipGroup
            label={t('resident.urgency')}
            value={field.value}
            onChange={(u) => {
              field.onChange(u);
              if (u === 'life_threatening') setLifeSheet(true);
            }}
            options={URGENCIES.map((u) => ({
              value: u,
              label: urgencyLabel(u),
              icon: u === 'life_threatening' ? 'rescue' : undefined,
            }))}
            testID="request-urgency"
          />
        )}
      />

      <View className="gap-3">
        <Controller
          control={control}
          name="householdMembers"
          render={({ field }) => (
            <CountField
              label={t('resident.householdMembers')}
              value={field.value}
              min={1}
              onChange={field.onChange}
            />
          )}
        />
        <Controller
          control={control}
          name="vulnerableMembers"
          render={({ field, fieldState }) => (
            <CountField
              label={t('resident.vulnerableMembers')}
              hint={t('resident.vulnerableHint')}
              value={field.value}
              min={0}
              max={values.householdMembers ?? 50}
              error={fieldState.error?.message}
              onChange={field.onChange}
            />
          )}
        />
      </View>

      <ControlledTextField
        control={control}
        name="details"
        label={t('resident.additionalDetails')}
        placeholder={t('resident.detailsPlaceholder')}
        multiline
        maxLength={1000}
        testID="request-details"
      />

      <Controller
        control={control}
        name="incidentId"
        render={({ field }) => (
          <SelectField
            label={t('resident.linkIncident')}
            options={incidentOptions}
            loading={myIncidents.isPending}
            value={field.value ?? NONE}
            onChange={(v) => field.onChange(v === NONE ? null : v)}
          />
        )}
      />

      <FeedbackDialog
        visible={lifeSheet}
        kind="warning"
        onClose={() => setLifeSheet(false)}
        title={t('resident.lifeTitle')}
        message={t('resident.lifeBody')}
        primary={{
          label: t('resident.callHotline'),
          destructive: true,
          icon: 'phone',
          onPress: () => Linking.openURL(`tel:${hotline}`),
        }}
        secondary={{ label: t('resident.sendWithoutCalling') }}
        testID="life-reminder"
      >
        <Text variant="title3" weight="semibold" selectable>
          {formatPhMobile(hotline)}
        </Text>
      </FeedbackDialog>
    </Screen>
  );
}
