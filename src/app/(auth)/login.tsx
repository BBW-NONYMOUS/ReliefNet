import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useRef } from 'react';
import { useForm } from 'react-hook-form';


import { Link, LinkText } from '@/components/gluestack/link';
import { VStack } from '@/components/gluestack/vstack';
import { Icon, toast } from '@/components/ui';
import { dialog } from '@/components/ui/dialogStore';
import { login } from '@/features/auth/api';
import {
  AuthButton as Button,
  AuthDivider,
  AuthFooterLink,
  AuthScreen,
  AuthTextField as ControlledTextField,
} from '@/features/auth/AuthScreen';
import { GoogleSignInButton } from '@/features/auth/GoogleSignInButton';
import { loginSchema, type LoginInput } from '@/features/auth/schemas';
import { useAuthStore } from '@/features/auth/store';
import { useT } from '@/i18n';
import { env } from '@/lib/env';
import { ApiError, applyFieldErrors } from '@/services/api';

import type { TextInput } from 'react-native';

/**
 * Login: two labelled fields with leading icons, "Forgot password?" tucked
 * under the password, one primary action. The keyboard "next" key moves from
 * the identifier to the password and "go" submits, so the form can be
 * completed without touching the screen.
 */
export default function Login() {
  const { t } = useT();
  const signIn = useAuthStore((s) => s.signIn);
  const passwordRef = useRef<TextInput | null>(null);
  const { control, handleSubmit, setError } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  const mutation = useMutation({
    mutationFn: login,
    onMutate: () => ({ toastId: toast.loading(t('auth.signingIn')) }),
    onSuccess: async (res) => {
      await signIn(res);
      toast.success(t('auth.signedIn', { name: res.user.fullName.split(' ')[0] }));
      router.replace(res.user.role === 'donor' ? '/donor' : '/resident');
    },
    onError: (e, _vars, ctx) => {
      toast.hide(ctx?.toastId);
      if (!applyFieldErrors(e, setError))
        dialog.error(t('common.errorTitle'), e instanceof ApiError ? e.message : undefined);
    },
  });
  const submit = handleSubmit((v) => mutation.mutate(v));

  return (
    <AuthScreen
      title={t('auth.welcomeBack')}
      subtitle={t('auth.loginSubtitle')}
      testID="login-screen"
    >
      <VStack space="lg">
        <ControlledTextField
          control={control}
          name="identifier"
          label={t('auth.identifier')}
          placeholder={t('auth.identifierPlaceholder')}
          left={<Icon name="user" size={18} color="text-secondary" />}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          keyboardType="email-address"
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => passwordRef.current?.focus()}
          testID="login-identifier"
        />
        <VStack space="xs">
          <ControlledTextField
            control={control}
            name="password"
            inputRef={passwordRef}
            label={t('auth.password')}
            placeholder={t('auth.passwordPlaceholder')}
            left={<Icon name="lock" size={18} color="text-secondary" />}
            secure
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={submit}
            testID="login-password"
          />
          <Link
            accessibilityRole="link"
            accessibilityLabel={t('auth.forgotPassword')}
            onPress={() => router.push('/forgot-password')}
            className="min-h-11 justify-center self-end"
          >
            <LinkText className="font-medium text-[13px] leading-[18px] text-primary no-underline">
              {t('auth.forgotPassword')}
            </LinkText>
          </Link>
        </VStack>
      </VStack>

      <Button
        title={t('auth.logIn')}
        trailingIcon="chevronRight"
        loading={mutation.isPending}
        onPress={submit}
        testID="login-submit"
      />

      {env.googleClientId ? (
        <VStack space="lg">
          <AuthDivider label={t('auth.or')} />
          <GoogleSignInButton />
        </VStack>
      ) : null}

      <AuthFooterLink
        prompt={t('auth.newHere')}
        label={t('auth.createAccount')}
        onPress={() => router.replace('/register')}
        className="pt-2"
      />
    </AuthScreen>
  );
}
