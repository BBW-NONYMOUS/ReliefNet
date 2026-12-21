import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { ActivityIndicator, Linking, Pressable, ScrollView, View } from 'react-native';

import { AppHeader } from '@/components/domain';
import { LocationPicker } from '@/components/domain/LocationPicker';
import {
  Button,
  Card,
  ChipGroup,
  ControlledSelectField,
  ControlledTextField,
  FieldLabel,
  Icon,
  Screen,
  Sheet,
  Text,
  toast,
} from '@/components/ui';
import { dialog } from '@/components/ui/dialogStore';
import { useUserPlace } from '@/features/auth/hooks';
import { useUser } from '@/features/auth/store';
import { useResidentDrafts } from '@/features/resident/drafts';
import { useSubmitIncident } from '@/features/resident/hooks';
import { reportSchema, type ReportForm } from '@/features/resident/schemas';
import { incidentIcon, incidentTypeLabel } from '@/features/shared/labels';
import { useLeaveGuard } from '@/features/shared/useLeaveGuard';
import { useT } from '@/i18n';
import { ApiError, applyFieldErrors } from '@/services/api';
import { deletePhoto, MAX_PHOTOS, pickPhotos, takePhoto, type PickResult } from '@/services/images';
import { getPermissionStatus, locateOnce } from '@/services/location';
import { INCIDENT_TYPES } from '@/types/domain';

const MANILA = { lat: 14.5995, lng: 120.9842 };

export default function ReportIncident() {
  const { t } = useT();
  const user = useUser();
  const { barangay } = useUserPlace();
  const draft = useResidentDrafts((s) => s.report);
  const saveDraft = useResidentDrafts((s) => s.saveReport);
  const clearDraft = useResidentDrafts((s) => s.clearReport);
  const submit = useSubmitIncident();
  const [locating, setLocating] = useState(false);
  const [rationaleOpen, setRationaleOpen] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    setError,
    getValues,
    formState: { errors },
  } = useForm<ReportForm>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      type: draft?.type,
      photos: draft?.photos ?? [],
      lat: draft?.lat ?? null,
      lng: draft?.lng ?? null,
      locationLabel: draft?.locationLabel ?? '',
      purokId: draft?.purokId ?? user?.purokId ?? '',
      householdsAffected: draft?.householdsAffected,
      description: draft?.description ?? '',
    },
  });

  // Persist every change so leaving the screen keeps the draft.
  const values = useWatch({ control });
  useEffect(() => {
    saveDraft(values as Partial<ReportForm>);
  }, [values, saveDraft]);
  useLeaveGuard({
    kind: 'draft',
    when:
      Boolean(
        values.type ||
        values.photos?.length ||
        values.description?.trim() ||
        values.locationLabel?.trim() ||
        values.householdsAffected,
      ) &&
      !submit.isPending &&
      !submit.isSuccess,
  });

  const photos = (values.photos ?? []) as ReportForm['photos'];
  const coords =
    values.lat != null && values.lng != null ? { lat: values.lat, lng: values.lng } : null;
  const center = barangay?.evacuationCenters[0]
    ? { lat: barangay.evacuationCenters[0].lat, lng: barangay.evacuationCenters[0].lng }
    : MANILA;

  const purokOptions = useMemo(
    () => (barangay?.puroks ?? []).map((p) => ({ value: p.id, label: p.name })),
    [barangay],
  );

  const addPhotos = async (source: 'camera' | 'library') => {
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) return toast.info(t('resident.photosMax', { max: MAX_PHOTOS }));
    setPhotoBusy(true);
    try {
      const res: PickResult = source === 'camera' ? await takePhoto() : await pickPhotos(remaining);
      if (res.status === 'denied') {
        dialog.show({
          kind: 'warning',
          title: t('dialogs.permissionTitle'),
          message: source === 'camera' ? t('resident.cameraDenied') : t('resident.libraryDenied'),
          primary: {
            label: t('dialogs.openSettings'),
            icon: 'settings',
            onPress: () => Linking.openSettings(),
          },
          secondary: { label: t('dialogs.notNow') },
        });
      } else if (res.status === 'ok') {
        setValue('photos', [...getValues('photos'), ...res.photos].slice(0, MAX_PHOTOS), {
          shouldDirty: true,
        });
      }
    } catch (error) {
      dialog.error(
        t('common.errorTitle'),
        error instanceof ApiError ? error.message : t('common.errorBody'),
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = (uri: string) => {
    deletePhoto(uri);
    setValue(
      'photos',
      getValues('photos').filter((p) => p.uri !== uri),
      { shouldDirty: true },
    );
  };

  const locate = async () => {
    setRationaleOpen(false);
    setLocating(true);
    try {
      const res = await locateOnce();
      if (res.status === 'ok') {
        setValue('lat', res.coords.lat);
        setValue('lng', res.coords.lng);
        if (res.label && !getValues('locationLabel'))
          setValue('locationLabel', res.label, { shouldValidate: true });
      } else if (res.status === 'denied') {
        dialog.show({
          kind: 'warning',
          title: t('dialogs.permissionTitle'),
          message: t('resident.locationDenied'),
          primary: {
            label: t('dialogs.openSettings'),
            icon: 'settings',
            onPress: () => Linking.openSettings(),
          },
          secondary: { label: t('dialogs.notNow') },
        });
      } else {
        dialog.error(t('common.errorTitle'), t('resident.locationDenied'));
      }
    } catch {
      dialog.error(t('common.errorTitle'), t('resident.locationDenied'));
    } finally {
      setLocating(false);
    }
  };

  const onUseGps = async () => {
    try {
      const status = await getPermissionStatus();
      if (status.granted) return locate();
      setRationaleOpen(true);
    } catch {
      dialog.error(t('common.errorTitle'), t('resident.locationDenied'));
    }
  };

  const onSubmit = handleSubmit((form) => {
    submit.mutate(
      {
        type: form.type,
        description: form.description,
        lat: form.lat,
        lng: form.lng,
        locationLabel: form.locationLabel,
        purokId: form.purokId,
        householdsAffected: form.householdsAffected,
        photos: form.photos,
        // eslint-disable-next-line react-hooks/purity -- runs on submit, not during render
        clientRef: `inc_${user?.id}_${Date.now()}`,
      },
      {
        onSuccess: (outcome) => {
          clearDraft();
          if (outcome === 'queued')
            dialog.reminder(t('resident.savedOffline'), t('resident.waitingBody'));
          else toast.success(t('resident.reportSent'));
          router.dismissTo({ pathname: '/resident/requests', params: { tab: 'incidents' } });
        },
        onError: (e) => {
          if (!applyFieldErrors(e, setError, { locationLabel: 'locationLabel' })) {
            dialog.error(t('common.errorTitle'), e instanceof ApiError ? e.message : undefined);
          }
        },
      },
    );
  });

  return (
    <Screen
      header={<AppHeader title={t('resident.reportTitle')} />}
      footer={
        <Button
          title={t('resident.submitReport')}
          variant="danger"
          leadingIcon="alert"
          loading={submit.isPending}
          onPress={onSubmit}
          testID="report-submit"
        />
      }
      testID="report-screen"
    >
      <Controller
        control={control}
        name="type"
        render={({ field, fieldState }) => (
          <ChipGroup
            label={t('resident.incidentTypeLabel')}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
            options={INCIDENT_TYPES.map((type) => ({
              value: type,
              label: incidentTypeLabel(type),
              icon: incidentIcon[type],
            }))}
            testID="report-type"
          />
        )}
      />

      <View className="gap-2">
        <FieldLabel>{t('resident.photosLabel', { max: MAX_PHOTOS })}</FieldLabel>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="-mx-4"
          contentContainerClassName="gap-2.5 px-4"
        >
          {photos.length < MAX_PHOTOS ? (
            <>
              <PhotoTile
                icon="camera"
                label={t('resident.camera')}
                onPress={() => addPhotos('camera')}
                busy={photoBusy}
                testID="report-camera"
              />
              <PhotoTile
                icon="images"
                label={t('resident.library')}
                onPress={() => addPhotos('library')}
                busy={photoBusy}
                testID="report-library"
              />
            </>
          ) : null}
          {photos.map((p, i) => (
            <View
              key={p.uri}
              className="h-[100px] w-[100px] overflow-hidden rounded-input bg-muted"
            >
              <Image
                source={{ uri: p.uri }}
                style={{ width: 100, height: 100 }}
                contentFit="cover"
                accessibilityLabel={t('resident.photoAlt', { n: i + 1 })}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('resident.removePhoto', { n: i + 1 })}
                onPress={() => removePhoto(p.uri)}
                hitSlop={6}
                className="absolute right-1 top-1 h-8 w-8 items-center justify-center rounded-full bg-black/60"
              >
                <Icon name="close" size={16} color="inverse" strokeWidth={2.5} />
              </Pressable>
            </View>
          ))}
        </ScrollView>
        {errors.photos?.message ? (
          <Text
            variant="caption"
            tone="danger"
            accessibilityRole="alert"
            testID="report-photos-error"
          >
            {errors.photos.message}
          </Text>
        ) : null}
      </View>

      <Card className="gap-3">
        <View className="flex-row items-center gap-2">
          <Icon name="pin" size={20} color="danger" />
          <Text variant="body" weight="semibold" className="flex-1">
            {t('resident.affectedArea')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onUseGps}
            disabled={locating}
            className="min-h-11 flex-row items-center gap-1.5 px-1"
            testID="report-gps"
          >
            {locating ? (
              <ActivityIndicator size="small" />
            ) : (
              <Icon name="locate" size={16} color="primary" />
            )}
            <Text variant="footnote" weight="semibold" tone="primary">
              {locating ? t('resident.locating') : t('resident.useGps')}
            </Text>
          </Pressable>
        </View>
        <LocationPicker
          value={coords}
          fallbackCenter={center}
          onChange={(c) => {
            setValue('lat', c.lat);
            setValue('lng', c.lng);
          }}
        />
        <ControlledTextField
          control={control}
          name="locationLabel"
          label={t('resident.specificLocation')}
          placeholder={t('resident.specificLocationPlaceholder')}
          testID="report-location"
        />
      </Card>

      <View className="flex-row gap-3">
        <ControlledSelectField
          control={control}
          name="purokId"
          label={t('common.purok')}
          options={purokOptions}
          className="flex-1"
        />
        <ControlledTextField
          control={control}
          name="householdsAffected"
          numeric
          label={t('resident.householdsAffected')}
          placeholder={t('resident.householdsPlaceholder')}
          className="flex-1"
          testID="report-households"
        />
      </View>

      <ControlledTextField
        control={control}
        name="description"
        label={t('resident.description')}
        placeholder={t('resident.descriptionPlaceholder')}
        multiline
        maxLength={2000}
        testID="report-description"
      />

      <Sheet
        visible={rationaleOpen}
        onClose={() => setRationaleOpen(false)}
        title={t('resident.locationRationaleTitle')}
        footer={
          <>
            <Button title={t('resident.allowLocation')} leadingIcon="locate" onPress={locate} />
            <Button
              title={t('resident.notNow')}
              variant="ghost"
              onPress={() => setRationaleOpen(false)}
            />
          </>
        }
      >
        <View className="px-5 pb-2">
          <Text variant="body" tone="secondary">
            {t('resident.locationRationale')}
          </Text>
        </View>
      </Sheet>
    </Screen>
  );
}

function PhotoTile({
  icon,
  label,
  onPress,
  busy,
  testID,
}: {
  icon: 'camera' | 'images';
  label: string;
  onPress: () => void;
  busy: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={busy}
      onPress={onPress}
      className="h-[100px] w-[100px] items-center justify-center gap-1.5 rounded-input border-[1.5px] border-dashed border-primary bg-card active:bg-primary-light"
    >
      {busy ? <ActivityIndicator /> : <Icon name={icon} size={24} color="primary" />}
      <Text variant="label" weight="medium" tone="primary">
        {label}
      </Text>
    </Pressable>
  );
}
