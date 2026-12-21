import * as SecureStore from 'expo-secure-store';

import { env } from '@/lib/env';

/**
 * Sanctum bearer tokens live in the OS keychain/keystore only.
 * Kept in memory after the first read so every request doesn't hit SecureStore.
 */
// SecureStore keys allow alphanumerics, periods, hyphens and underscores.
// Hex encoding keeps backend namespaces distinct without invalid URL characters.
const tokenNamespace = Array.from(env.backendStorageId, (c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
const ACCESS_KEY = `reliefnet.${tokenNamespace}.accessToken`;
const REFRESH_KEY = `reliefnet.${tokenNamespace}.refreshToken`;

let cachedAccess: string | null | undefined;

export interface TokenPair {
  accessToken: string;
  refreshToken?: string | null;
}

export async function getAccessToken(): Promise<string | null> {
  if (cachedAccess !== undefined) return cachedAccess;
  cachedAccess = await SecureStore.getItemAsync(ACCESS_KEY);
  return cachedAccess;
}

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_KEY);
}

export async function saveTokens({ accessToken, refreshToken }: TokenPair): Promise<void> {
  cachedAccess = accessToken;
  await SecureStore.setItemAsync(ACCESS_KEY, accessToken);
  if (refreshToken) await SecureStore.setItemAsync(REFRESH_KEY, refreshToken);
}

export async function clearTokens(): Promise<void> {
  cachedAccess = null;
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_KEY),
    SecureStore.deleteItemAsync(REFRESH_KEY),
  ]);
}
