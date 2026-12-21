import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';

import { HStack } from '@/components/gluestack/hstack';
import { VStack } from '@/components/gluestack/vstack';
import { EmptyState, Icon, Text } from '@/components/ui';
import { dialog } from '@/components/ui/dialogStore';
import { requestPasswordReset } from '@/features/auth/api';
import {
  AuthButton as Button,
  AuthFooterLink,
  AuthScreen,
  AuthTextField as ControlledTextField,
} from '@/features/auth/AuthScreen';
import { forgotSchema, type ForgotInput } from '@/features/auth/schemas';
import { useT } from '@/i18n';
import { ApiError, applyFieldErrors } from '@/services/api';

export default function ForgotPassword() {
  const { t } = useT();
  const { control, handleSubmit, setError, getValues } = useForm<ForgotInput>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { identifier: '' },
  });
  const mutation = useMutation({
    mutationFn: requestPasswordReset,
    onError: (e) => {
      if (!applyFieldErrors(e, setError)) {
        dialog.error(t('common.errorTitle'), e instanceof ApiError ? e.message : undefined);
      }
    },
  });
  const submit = handleSubmit((v) => mutation.mutate(v));

  if (mutation.isSuccess) {
    return (
      <AuthScreen title={t('auth.forgotTitle')}>
        <EmptyState
          icon="checkCircle"
          tone="success"
          title={t('auth.forgotTitle')}
          body={`${t('auth.resetSent', { identifier: getValues('identifier') })} ${t('auth.noEmailHelp')}`}
          action={{ label: t('auth.backToLogin'), onPress: () => router.replace('/login') }}
        />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title={t('auth.forgotTitle')}
      subtitle={t('auth.forgotSubtitle')}
      testID="forgot-password-screen"
    >
      <VStack space="lg">
        <ControlledTextField
          control={control}
          name="identifier"
          label={t('auth.identifier')}
          placeholder={t('auth.identifierPlaceholder')}
          left={<Icon name="user" size={18} color="text-secondary" />}
          autoCapitalize="none"
          keyboardType="email-address"
          returnKeyType="send"
          onSubmitEditing={submit}
          autoFocus
        />
        <Button title={t('auth.sendReset')} loading={mutation.isPending} onPress={submit} />
        {/* Reset links only go to email; mobile-only accounts need the barangay to add one. */}
        <HStack space="sm" className="items-start rounded-input bg-bg p-3.5">
          <Icon name="info" size={18} color="text-secondary" />
          <Text variant="footnote" tone="secondary" className="flex-1">
            {t('auth.noEmailHelp')}
          </Text>
        </HStack>
      </VStack>
      <AuthFooterLink
        prompt={t('auth.haveAccount')}
        label={t('auth.backToLogin')}
        onPress={() => router.replace('/login')}
      />
    </AuthScreen>
  );
}
