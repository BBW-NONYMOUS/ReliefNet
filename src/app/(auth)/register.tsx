import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { router, Stack, useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Controller, useForm, useWatch, type FieldPath } from 'react-hook-form';
import { AccessibilityInfo, BackHandler, Pressable, View } from 'react-native';
import { FadeIn, FadeInLeft, FadeInRight, useReducedMotion } from 'react-native-reanimated';

import { HStack } from '@/components/gluestack/hstack';
import { VStack } from '@/components/gluestack/vstack';
import {
  Button,
  Checkbox,
  CountField,
  Icon,
  SegmentedControl,
  SelectField,
  Text,
  toast,
  Toggle,
} from '@/components/ui';
import { dialog } from '@/components/ui/dialogStore';
import { register } from '@/features/auth/api';
import {
  AuthButton,
  AuthFooterLink,
  AuthScreen,
  AuthTextField as ControlledTextField,
} from '@/features/auth/AuthScreen';
import { useLocations } from '@/features/auth/hooks';
import { RegisterProgress } from '@/features/auth/RegisterProgress';
import { RoleChoice } from '@/features/auth/RoleChoice';
import {
  passwordStrength,
  REGISTER_STEPS,
  registerSchema,
  registerStepOf,
  type RegisterInput,
} from '@/features/auth/schemas';
import { useAuthStore } from '@/features/auth/store';
import { useLeaveGuard } from '@/features/shared/useLeaveGuard';
import { useT } from '@/i18n';
import { cn } from '@/lib/cn';
import { env } from '@/lib/env';
import { AnimatedView, EASE_OUT, FADE_IN, FADE_OUT, REFLOW } from '@/lib/motion';
import { ApiError } from '@/services/api';

import type { ScrollView, TextInput } from 'react-native';

const LAST_STEP = REGISTER_STEPS.length - 1;
/** Server field names that differ from the form's. */
const SERVER_FIELDS: Record<string, FieldPath<RegisterInput>> = { privacyConsentAt: 'consent' };
const FIELD_CLASS = 'min-h-[52px] rounded-input';
/** Step names follow the role: residents describe their home, donors only a location. */
const stepLabelKeys = (role: RegisterInput['role'] | undefined) =>
  [
    'auth.stepPersonal',
    role === 'resident' ? 'auth.stepHousehold' : 'auth.stepLocation',
    'auth.stepSecurity',
  ] as const;

// A step slides in from the side it comes from; reduced motion just fades.
const ENTER_FORWARD = FadeInRight.duration(260).easing(EASE_OUT);
const ENTER_BACK = FadeInLeft.duration(260).easing(EASE_OUT);
const ENTER_REDUCED = FadeIn.duration(200);

/**
 * Registration in three short steps — about you, location, account security —
 * with a numbered progress indicator and Back / Continue pinned above the
 * keyboard. Each Continue validates only that step; values survive moving
 * between steps and failed requests. Server errors send the user back to the
 * step that owns the field.
 */
export default function Register() {
  const { t } = useT();
  const signIn = useAuthStore((s) => s.signIn);
  const locations = useLocations();
  const reduced = useReducedMotion();
  const scrollRef = useRef<ScrollView | null>(null);
  const mobileRef = useRef<TextInput | null>(null);
  const emailRef = useRef<TextInput | null>(null);
  const addressRef = useRef<TextInput | null>(null);
  const passwordRef = useRef<TextInput | null>(null);
  const confirmRef = useRef<TextInput | null>(null);
  const inFlight = useRef(false);

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [navigated, setNavigated] = useState(false);

  const { control, formState, handleSubmit, setError, setValue, clearErrors, trigger } =
    useForm<RegisterInput>({
      resolver: zodResolver(registerSchema),
      mode: 'onTouched',
      defaultValues: {
        role: undefined,
        fullName: '',
        mobile: '',
        email: '',
        barangayId: '',
        purokId: '',
        address: '',
        householdMembers: 1,
        vulnerableMembers: 0,
        prefersSms: false,
        donorType: 'individual',
        organizationName: '',
        password: '',
        confirmPassword: '',
        consent: false,
      },
    });
  const [role, barangayId, password, donorType, householdMembers, vulnerableMembers] = useWatch({
    control,
    name: ['role', 'barangayId', 'password', 'donorType', 'householdMembers', 'vulnerableMembers'],
  });
  const isResident = role === 'resident';
  const isOrganization = role === 'donor' && donorType === 'organization';

  const stepLabels = useMemo(() => stepLabelKeys(role).map((key) => t(key)), [role, t]);

  const goTo = useCallback(
    (next: number) => {
      setDirection(next > step ? 1 : -1);
      setNavigated(true);
      setStep(next);
      scrollRef.current?.scrollTo({ y: 0, animated: !reduced });
      AccessibilityInfo.announceForAccessibility(
        t('auth.stepProgress', {
          n: next + 1,
          total: REGISTER_STEPS.length,
          label: stepLabels[next] ?? '',
        }),
      );
    },
    [step, reduced, t, stepLabels],
  );

  // Android back steps backwards through the form before leaving it.
  useFocusEffect(
    useCallback(() => {
      if (step === 0) return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        goTo(step - 1);
        return true;
      });
      return () => sub.remove();
    }, [step, goTo]),
  );

  // ── Locations ────────────────────────────────────────────────────────────
  const barangays = useMemo(() => locations.data ?? [], [locations.data]);
  const loadingLocations = !locations.data && (locations.isPending || locations.isFetching);
  const locationsFailed = !locations.data && locations.isError && !locations.isFetching;
  const noBarangays = Boolean(locations.data) && barangays.length === 0;

  const barangayOptions = useMemo(
    () =>
      barangays.map((b) => ({
        value: b.id,
        label: t('common.brgy', { name: b.name }),
        description: b.municipality,
      })),
    [barangays, t],
  );
  const purokOptions = useMemo(
    () =>
      (barangays.find((b) => b.id === barangayId)?.puroks ?? []).map((p) => ({
        value: p.id,
        label: p.name,
      })),
    [barangays, barangayId],
  );
  const noPuroks = Boolean(barangayId) && purokOptions.length === 0 && !loadingLocations;

  // ── Submit ───────────────────────────────────────────────────────────────
  const mutation = useMutation({
    mutationFn: register,
    onMutate: () => ({ toastId: toast.loading(t('auth.creatingAccount')) }),
    onSuccess: async (res, _vars, ctx) => {
      if ('pendingApproval' in res) {
        // Residents are approved by their barangay or purok president before they can sign in.
        toast.hide(ctx?.toastId);
        dialog.show({
          kind: 'success',
          title: t('auth.pendingApprovalTitle'),
          message: t('auth.pendingApprovalBody'),
          primary: { label: t('auth.backToLogin') },
        });
        router.replace('/login');
        return;
      }
      await signIn(res);
      toast.success(t('auth.accountCreated', { name: res.user.fullName.split(' ')[0] }));
      router.replace(res.user.role === 'donor' ? '/donor' : '/resident');
    },
    onError: (e, _vars, ctx) => {
      toast.hide(ctx?.toastId);
      const fieldErrors = e instanceof ApiError && e.kind === 'validation' ? e.fieldErrors : {};
      let firstStep = Infinity;
      let unplaced: string | undefined;
      for (const [key, message] of Object.entries(fieldErrors)) {
        const field = SERVER_FIELDS[key] ?? (key as FieldPath<RegisterInput>);
        const owner = registerStepOf(field);
        if (owner < 0) {
          unplaced ??= message;
          continue;
        }
        setError(field, { type: 'server', message });
        firstStep = Math.min(firstStep, owner);
      }
      if (firstStep !== Infinity && firstStep !== step) goTo(firstStep);
      // Anything we can't pin to a visible field must still be seen.
      if (firstStep === Infinity || unplaced) {
        dialog.error(
          t('common.errorTitle'),
          unplaced ?? (e instanceof ApiError ? e.message : undefined),
        );
      } else {
        toast.hide(ctx?.toastId);
      }
    },
    onSettled: () => {
      inFlight.current = false;
    },
  });

  // Nothing here is saved, so ask before the screen is closed with answers in it.
  useLeaveGuard({
    kind: 'discard',
    when: formState.isDirty && !mutation.isPending && !mutation.isSuccess,
  });

  // Built inside the press handler so its callbacks are clearly event-time only.
  const submit = () =>
    handleSubmit(
      (values) => {
        if (inFlight.current) return; // a double tap must not create two accounts
        inFlight.current = true;
        mutation.mutate(values);
      },
      (errors) => {
        const owners = Object.keys(errors)
          .map(registerStepOf)
          .filter((s) => s >= 0);
        if (owners.length && Math.min(...owners) !== step) goTo(Math.min(...owners));
      },
    )();

  const next = async () => {
    const valid = await trigger([...REGISTER_STEPS[step]!.fields], { shouldFocus: true });
    if (!valid) {
      AccessibilityInfo.announceForAccessibility(t('auth.checkStep'));
      return;
    }
    if (step === LAST_STEP) submit();
    else goTo(step + 1);
  };

  const strength = passwordStrength(password ?? '');
  const strengthKey = (['weak', 'weak', 'fair', 'good', 'strong'] as const)[strength];
  const privacyUrl = env.apiUrl ? `${env.apiUrl}/privacy` : null;

  const stepEntering = !navigated
    ? undefined
    : reduced
      ? ENTER_REDUCED
      : direction === 1
        ? ENTER_FORWARD
        : ENTER_BACK;

  return (
    <>
      {/* Don't let an iOS edge swipe throw away a half-finished form. */}
      <Stack.Screen options={{ gestureEnabled: step === 0 }} />
      <AuthScreen
        title={t('auth.registerTitle')}
        testID="register-screen"
        compact
        scrollRef={scrollRef}
        onBack={step > 0 ? () => goTo(step - 1) : undefined}
        footer={
          <>
            {step > 0 ? (
              <Button
                title={t('common.back')}
                variant="ghost"
                block={false}
                leadingIcon="chevronLeft"
                onPress={() => goTo(step - 1)}
                disabled={mutation.isPending}
                className="min-h-[54px] rounded-2xl px-5"
                testID="register-back"
              />
            ) : null}
            <AuthButton
              title={step === LAST_STEP ? t('auth.registerTitle') : t('common.next')}
              trailingIcon={step === LAST_STEP ? 'check' : 'chevronRight'}
              accessibilityHint={
                step === LAST_STEP
                  ? undefined
                  : t('auth.nextStepHint', { label: stepLabels[step + 1] ?? '' })
              }
              loading={step === LAST_STEP && mutation.isPending}
              onPress={next}
              className="flex-1"
              testID={step === LAST_STEP ? 'register-submit' : 'register-continue'}
            />
          </>
        }
      >
        <RegisterProgress step={step} labels={stepLabels} />

        <AnimatedView key={step} entering={stepEntering} layout={REFLOW}>
          {step === 0 ? (
            <VStack space="lg" testID="register-step-personal">
              <Controller
                control={control}
                name="role"
                render={({ field, fieldState }) => (
                  <VStack space="sm">
                    <RoleChoice
                      testID="register-role"
                      label={t('auth.registeringAs')}
                      question={t('auth.roleQuestion')}
                      placeholder={t('auth.rolePlaceholder')}
                      footnote={t('auth.staffNote')}
                      autoOpen
                      value={field.value}
                      error={fieldState.error?.message}
                      onChange={(v) => {
                        field.onChange(v);
                        field.onBlur();
                        // Each role has its own requirements; drop the other role's errors.
                        if (v === 'donor') {
                          clearErrors([
                            'purokId',
                            'address',
                            'householdMembers',
                            'vulnerableMembers',
                          ]);
                        } else {
                          clearErrors(['donorType', 'organizationName']);
                        }
                      }}
                      options={[
                        {
                          value: 'resident',
                          title: t('auth.resident'),
                          hint: t('auth.residentHint'),
                          artwork: 'shelter',
                        },
                        {
                          value: 'donor',
                          title: t('auth.donor'),
                          hint: t('auth.donorHint'),
                          artwork: 'donor',
                        },
                      ]}
                    />
                  </VStack>
                )}
              />
              {role === 'donor' ? (
                <AnimatedView
                  entering={FADE_IN}
                  exiting={FADE_OUT}
                  layout={REFLOW}
                  className="gap-4"
                  testID="register-donor-details"
                >
                  <Controller
                    control={control}
                    name="donorType"
                    render={({ field, fieldState }) => (
                      <View className="gap-1.5">
                        <Text variant="footnote" weight="medium" tone="secondary">
                          {t('auth.donatingAs')}
                        </Text>
                        <SegmentedControl
                          testID="register-donor-type"
                          value={field.value ?? 'individual'}
                          onChange={(v) => {
                            field.onChange(v);
                            field.onBlur();
                            if (v === 'individual') clearErrors('organizationName');
                          }}
                          segments={[
                            { value: 'individual', label: t('auth.donorIndividual') },
                            { value: 'organization', label: t('auth.donorOrganization') },
                          ]}
                        />
                        {fieldState.error ? (
                          <Text variant="label" tone="danger">
                            {fieldState.error.message}
                          </Text>
                        ) : null}
                      </View>
                    )}
                  />
                  {isOrganization ? (
                    <AnimatedView entering={FADE_IN} exiting={FADE_OUT}>
                      <ControlledTextField
                        control={control}
                        name="organizationName"
                        label={t('auth.organizationName')}
                        placeholder={t('auth.organizationPlaceholder')}
                        left={<Icon name="users" size={18} color="text-secondary" />}
                        autoCapitalize="words"
                        autoComplete="organization"
                        textContentType="organizationName"
                        returnKeyType="next"
                        testID="register-organization"
                      />
                    </AnimatedView>
                  ) : null}
                </AnimatedView>
              ) : null}
              <ControlledTextField
                control={control}
                name="fullName"
                label={isOrganization ? t('auth.contactName') : t('auth.fullName')}
                placeholder={t('auth.fullNamePlaceholder')}
                left={<Icon name="user" size={18} color="text-secondary" />}
                autoComplete="name"
                textContentType="name"
                autoCapitalize="words"
                returnKeyType="next"
                blurOnSubmit={false}
                onSubmitEditing={() => mobileRef.current?.focus()}
                testID="register-name"
              />
              <ControlledTextField
                control={control}
                name="mobile"
                inputRef={mobileRef}
                label={t('auth.mobile')}
                placeholder={t('auth.mobilePlaceholder')}
                helper={t('auth.mobileHelper')}
                left={<Icon name="phone" size={18} color="text-secondary" />}
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                returnKeyType="next"
                blurOnSubmit={false}
                onSubmitEditing={() => emailRef.current?.focus()}
                testID="register-mobile"
              />
              <ControlledTextField
                control={control}
                name="email"
                inputRef={emailRef}
                label={isOrganization ? t('auth.orgEmail') : t('auth.emailOptional')}
                helper={isOrganization ? t('auth.orgEmailHelper') : t('auth.emailHelper')}
                placeholder={t('auth.emailPlaceholder')}
                left={<Icon name="doc" size={18} color="text-secondary" />}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={next}
                testID="register-email"
              />
              <AuthFooterLink
                prompt={t('auth.haveAccount')}
                label={t('auth.logIn')}
                onPress={() => router.replace('/login')}
              />
            </VStack>
          ) : null}

          {step === 1 ? (
            <VStack space="lg" testID="register-step-location">
              {locationsFailed ? (
                <View
                  className="gap-3 rounded-input border border-danger bg-danger-light p-4"
                  accessibilityLiveRegion="polite"
                  testID="register-locations-error"
                >
                  <HStack space="sm" className="items-start">
                    <Icon name="offline" size={20} color="danger" />
                    <Text variant="footnote" className="flex-1 text-danger-ink">
                      {t('auth.locationsError')}
                    </Text>
                  </HStack>
                  <Button
                    title={t('common.retry')}
                    variant="secondary"
                    size="sm"
                    block={false}
                    leadingIcon="refresh"
                    onPress={() => locations.refetch()}
                    testID="register-locations-retry"
                  />
                </View>
              ) : null}

              <Controller
                control={control}
                name="barangayId"
                render={({ field, fieldState }) => (
                  <SelectField
                    label={t('common.barangay')}
                    placeholder={t('auth.selectBarangay')}
                    value={field.value}
                    options={barangayOptions}
                    onChange={(v) => {
                      if (v === field.value) return;
                      field.onChange(v);
                      field.onBlur();
                      // A purok only makes sense inside its barangay.
                      setValue('purokId', '');
                      clearErrors('purokId');
                    }}
                    error={fieldState.error?.message}
                    helper={noBarangays ? t('auth.locationsEmpty') : undefined}
                    loading={loadingLocations}
                    loadingText={t('auth.locationsLoading')}
                    emptyText={t('auth.locationsEmpty')}
                    disabled={locationsFailed || noBarangays}
                    triggerClassName={FIELD_CLASS}
                    testID="register-barangay"
                  />
                )}
              />

              {isResident ? (
                <AnimatedView entering={FADE_IN} exiting={FADE_OUT} layout={REFLOW}>
                  <Controller
                    control={control}
                    name="purokId"
                    render={({ field, fieldState }) => (
                      <SelectField
                        label={t('common.purok')}
                        placeholder={barangayId ? t('auth.selectPurok') : t('common.select')}
                        value={field.value}
                        options={purokOptions}
                        onChange={(v) => {
                          field.onChange(v);
                          field.onBlur();
                        }}
                        error={fieldState.error?.message}
                        helper={
                          !barangayId
                            ? t('auth.selectBarangayFirst')
                            : noPuroks
                              ? t('auth.noPuroks')
                              : undefined
                        }
                        emptyText={t('auth.noPuroks')}
                        disabled={!barangayId || noPuroks}
                        triggerClassName={FIELD_CLASS}
                        testID="register-purok"
                      />
                    )}
                  />
                </AnimatedView>
              ) : null}

              {isResident ? (
                <AnimatedView entering={FADE_IN} exiting={FADE_OUT} layout={REFLOW}>
                  <ControlledTextField
                    control={control}
                    name="address"
                    inputRef={addressRef}
                    label={t('auth.homeAddress')}
                    placeholder={t('auth.homeAddressPlaceholder')}
                    left={<Icon name="pin" size={18} color="text-secondary" />}
                    autoComplete="street-address"
                    textContentType="fullStreetAddress"
                    returnKeyType="next"
                    onSubmitEditing={next}
                    testID="register-address"
                  />
                </AnimatedView>
              ) : (
                <Text variant="label" tone="secondary">
                  {t('auth.donorNote')}
                </Text>
              )}

              {isResident ? (
                <AnimatedView
                  entering={FADE_IN}
                  exiting={FADE_OUT}
                  layout={REFLOW}
                  className="gap-3"
                  testID="register-household"
                >
                  <View className="gap-0.5">
                    <Text variant="subhead" weight="semibold">
                      {t('auth.householdTitle')}
                    </Text>
                    <Text variant="footnote" tone="secondary">
                      {t('auth.householdHelper')}
                    </Text>
                  </View>
                  <Controller
                    control={control}
                    name="householdMembers"
                    render={({ field, fieldState }) => (
                      <CountField
                        label={t('resident.householdMembers')}
                        value={field.value ?? 1}
                        min={1}
                        error={fieldState.error?.message}
                        onChange={(n) => {
                          field.onChange(n);
                          field.onBlur();
                          // Vulnerable members are part of the household.
                          if ((vulnerableMembers ?? 0) > n) setValue('vulnerableMembers', n);
                        }}
                        testID="register-household-members"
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
                        value={field.value ?? 0}
                        min={0}
                        max={householdMembers ?? 50}
                        error={fieldState.error?.message}
                        onChange={(n) => {
                          field.onChange(n);
                          field.onBlur();
                        }}
                        testID="register-vulnerable-members"
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="prefersSms"
                    render={({ field }) => (
                      <View className="min-h-14 flex-row items-center gap-3 rounded-field border border-border bg-card py-2 pl-4 pr-3">
                        <View className="flex-1">
                          <Text variant="body" weight="medium">
                            {t('auth.smsAlerts')}
                          </Text>
                          <Text variant="label" tone="secondary">
                            {t('auth.smsAlertsHint')}
                          </Text>
                        </View>
                        <Toggle
                          accessibilityLabel={t('auth.smsAlerts')}
                          value={Boolean(field.value)}
                          onValueChange={field.onChange}
                          testID="register-sms"
                        />
                      </View>
                    )}
                  />
                </AnimatedView>
              ) : null}
            </VStack>
          ) : null}

          {step === 2 ? (
            <VStack space="lg" testID="register-step-security">
              <VStack space="sm">
                <ControlledTextField
                  control={control}
                  name="password"
                  inputRef={passwordRef}
                  label={t('auth.newPassword')}
                  placeholder={t('auth.newPasswordPlaceholder')}
                  helper={strength > 0 ? undefined : t('auth.passwordHelper')}
                  left={<Icon name="lock" size={18} color="text-secondary" />}
                  secure
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="next"
                  blurOnSubmit={false}
                  onSubmitEditing={() => confirmRef.current?.focus()}
                  testID="register-password"
                />
                {strength > 0 ? (
                  <AnimatedView entering={FADE_IN} exiting={FADE_OUT}>
                    <VStack
                      space="xs"
                      accessible
                      accessibilityLabel={t('auth.strengthLabel', {
                        level: t(`auth.strength.${strengthKey}`),
                      })}
                    >
                      <HStack space="xs">
                        {[1, 2, 3, 4].map((i) => (
                          <View
                            key={i}
                            className={cn(
                              'h-1.5 flex-1 rounded-full',
                              i > strength
                                ? 'bg-muted'
                                : strength <= 1
                                  ? 'bg-danger'
                                  : strength === 2
                                    ? 'bg-warning'
                                    : 'bg-success',
                            )}
                          />
                        ))}
                      </HStack>
                      <Text
                        variant="label"
                        tone={strength <= 1 ? 'danger' : strength === 2 ? 'warning' : 'success'}
                      >
                        {t('auth.strengthLabel', { level: t(`auth.strength.${strengthKey}`) })}
                      </Text>
                    </VStack>
                  </AnimatedView>
                ) : null}
              </VStack>
              <ControlledTextField
                control={control}
                name="confirmPassword"
                inputRef={confirmRef}
                label={t('auth.confirmPassword')}
                placeholder={t('auth.confirmPasswordPlaceholder')}
                left={<Icon name="lock" size={18} color="text-secondary" />}
                secure
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="done"
                testID="register-confirm-password"
              />

              <View className="gap-3 rounded-input border border-border bg-bg p-4">
                <HStack space="sm" className="items-start">
                  <Icon name="shield" size={20} color="teal" />
                  <Text variant="footnote" tone="secondary" className="flex-1">
                    {isResident ? t('auth.privacySummaryResident') : t('auth.privacySummaryDonor')}
                  </Text>
                </HStack>
                {privacyUrl ? (
                  <Pressable
                    accessibilityRole="link"
                    accessibilityHint={privacyUrl}
                    hitSlop={8}
                    onPress={() => WebBrowser.openBrowserAsync(privacyUrl).catch(() => {})}
                    className="min-h-11 flex-row items-center gap-1.5 self-start"
                    testID="register-privacy-link"
                  >
                    <Text variant="footnote" weight="semibold" tone="primary" className="underline">
                      {t('auth.readPrivacy')}
                    </Text>
                    <Icon name="globe" size={14} color="primary" />
                  </Pressable>
                ) : null}
                <Controller
                  control={control}
                  name="consent"
                  render={({ field, fieldState }) => (
                    <Checkbox
                      checked={field.value}
                      onChange={(v) => {
                        field.onChange(v);
                        field.onBlur();
                      }}
                      label={isResident ? t('auth.consentResident') : t('auth.consentDonor')}
                      labelClassName="text-[15px] leading-[22px] text-text"
                      error={fieldState.error?.message}
                      testID="register-consent"
                    />
                  )}
                />
              </View>
            </VStack>
          ) : null}
        </AnimatedView>
      </AuthScreen>
    </>
  );
}
