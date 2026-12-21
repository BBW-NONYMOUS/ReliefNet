import { env } from '@/lib/env';

/** Browser sessions stay in this tab, separate from native keychain storage. */
const ACCESS_KEY = `${env.backendStorageId}.accessToken`;
const REFRESH_KEY = `${env.backendStorageId}.refreshToken`;
const memory = new Map<string, string>();
let storageUnavailable = false;

export interface TokenPair {
  accessToken: string;
  refreshToken?: string | null;
}

function read(key: string): string | null {
  // Never share server-side tokens through module state during rendering.
  if (typeof window === 'undefined') return null;
  if (storageUnavailable) return memory.get(key) ?? null;
  try {
    const value = window.sessionStorage.getItem(key);
    if (value === null) memory.delete(key);
    else memory.set(key, value);
    return value;
  } catch {
    storageUnavailable = true;
    return memory.get(key) ?? null;
  }
}

function write(key: string, value: string | null): void {
  if (typeof window === 'undefined') return;
  if (value === null) memory.delete(key);
  else memory.set(key, value);
  try {
    if (value === null) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, value);
  } catch {
    storageUnavailable = true;
    // Restricted browser contexts can still sign in for this page lifetime.
  }
}

export async function getAccessToken(): Promise<string | null> {
  return read(ACCESS_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return read(REFRESH_KEY);
}

export async function saveTokens({ accessToken, refreshToken }: TokenPair): Promise<void> {
  write(ACCESS_KEY, accessToken);
  write(REFRESH_KEY, refreshToken ?? null);
}

export async function clearTokens(): Promise<void> {
  write(ACCESS_KEY, null);
  write(REFRESH_KEY, null);
}
