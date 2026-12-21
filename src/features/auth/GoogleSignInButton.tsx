import * as Google from 'expo-auth-session/providers/google';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui';
import { dialog } from '@/components/ui/dialogStore';
import { t } from '@/i18n';
import { env } from '@/lib/env';
import { ApiError } from '@/services/api';

import { loginWithGoogle } from './api';
import { useAuthStore } from './store';

WebBrowser.maybeCompleteAuthSession();

/**
 * Google sign-in via expo-auth-session. Only rendered when GOOGLE_CLIENT_ID is
 * configured. The ID token is exchanged by the backend (POST /auth/google);
 * that exchange is stubbed until Prompt 7 adds it.
 */
export function GoogleSignInButton() {
  const signIn = useAuthStore((s) => s.signIn);
  const [busy, setBusy] = useState(false);
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: env.googleClientId,
    androidClientId: env.googleClientId,
    iosClientId: env.googleClientId,
    webClientId: env.googleClientId,
  });

  useEffect(() => {
    if (response?.type !== 'success') return;
    const idToken = response.params.id_token;
    if (!idToken) return;
    // Reacting to the auth session's response (an external system).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBusy(true);
    loginWithGoogle(idToken)
      .then(async (res) => {
        await signIn(res);
        router.replace(res.user.role === 'donor' ? '/donor' : '/resident');
      })
      .catch((e) =>
        dialog.error(t('common.errorTitle'), e instanceof ApiError ? e.message : undefined),
      )
      .finally(() => setBusy(false));
  }, [response, signIn]);

  return (
    <Button
      title={t('auth.continueWithGoogle')}
      variant="ghost"
      leadingIcon="globe"
      loading={busy}
      disabled={!request}
      onPress={() => promptAsync()}
    />
  );
}
