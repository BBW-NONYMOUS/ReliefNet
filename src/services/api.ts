import axios, {
  type AxiosRequestConfig,
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';

import { env } from '@/lib/env';

import { clearTokens, getAccessToken, getRefreshToken, saveTokens } from './secureToken';

import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

export type ApiErrorKind =
  | 'configuration'
  | 'network'
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'rateLimited'
  | 'server';

/** Normalised error every screen can render without knowing about axios. */
export class ApiError extends Error {
  constructor(
    public kind: ApiErrorKind,
    message: string,
    public status?: number,
    public fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * One URL path segment built from an id, which often comes from a deep link or push
 * payload. Anything but a plain id (`..`, `/`, `%2F`, `?`) is rejected before a request
 * is sent, so a crafted link cannot steer an authenticated call to another endpoint.
 */
export function pathId(id: string | number): string {
  const segment = String(id);
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(segment)) throw new ApiError('notFound', 'Not found.');
  return segment;
}

export function isNetworkError(e: unknown): boolean {
  return e instanceof ApiError ? e.kind === 'network' : axios.isAxiosError(e) && !e.response;
}

export type OwnedRequestConfig = AxiosRequestConfig & {
  _ownerId?: string;
  _sessionUserId?: string;
};
type RetriableConfig = InternalAxiosRequestConfig & {
  _retried?: boolean;
  _skipAuth?: boolean;
  _ownerId?: string;
  _sessionUserId?: string;
};
let sessionUser: (() => string | undefined) | undefined;
export function configureApiSession(reader: () => string | undefined) {
  sessionUser = reader;
}

let unauthorizedHandler: (() => void) | null = null;
/** Called once the session is unrecoverable (refresh failed) — the auth store logs out. */
export function onUnauthorized(handler: () => void) {
  unauthorizedHandler = handler;
}

/** RELIEFNET Laravel API (routes/api.php, docs/api-contract.md). */
export const api: AxiosInstance = axios.create({
  baseURL: `${env.apiUrl}/api/v1`,
  timeout: 20_000,
  headers: { Accept: 'application/json' },
});

api.interceptors.request.use(async (config) => {
  if (!env.apiUrl) {
    throw new ApiError(
      'configuration',
      'The service is not configured yet. Please contact the app administrator.',
    );
  }
  const c = config as RetriableConfig;
  c._sessionUserId = sessionUser?.();
  if (!c._skipAuth) {
    const token = await getAccessToken();
    if (c._ownerId && sessionUser?.() !== c._ownerId)
      throw new ApiError('unauthorized', 'Sign in to sync your saved submissions.');
    if (token) c.headers.set('Authorization', `Bearer ${token}`);
  }
  return c;
});

// Single-flight refresh: concurrent 401s wait on the same promise.
let refreshing: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return false;
  try {
    const { data } = await api.post<{ data: { accessToken: string; refreshToken?: string } }>(
      '/auth/refresh',
      { refreshToken },
      { _skipAuth: true } as RetriableConfig,
    );
    // A logout or account switch during refresh must not restore the old session.
    if ((await getRefreshToken()) !== refreshToken) return false;
    if (!data?.data?.accessToken)
      throw new ApiError('server', 'The server did not confirm the renewed session.');
    await saveTokens(data.data);
    return true;
  } catch (error) {
    // Connectivity/5xx/429 failures do not mean the saved session is invalid.
    if (
      error instanceof ApiError &&
      ['unauthorized', 'forbidden', 'validation'].includes(error.kind)
    )
      return false;
    throw error;
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const isAuthRoute = config?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && config && !config._retried && !isAuthRoute) {
      config._retried = true;
      refreshing ??= refreshSession().finally(() => {
        refreshing = null;
      });
      const refreshed = await refreshing;
      if (config._sessionUserId !== sessionUser?.())
        throw new ApiError('unauthorized', 'The active account changed.');
      if (refreshed) return api.request(config);
      await clearTokens();
      unauthorizedHandler?.();
    }
    throw toApiError(error);
  },
);

interface LaravelErrorBody {
  message?: string;
  errors?: Record<string, string[] | string>;
}

// for API error handling, normalize axios errors into ApiError instances

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  // AxiosError is a type guard, but it doesn't narrow the type of `error` in TypeScript 6.0.3, so we need to assert the type of `error.response` below.

  if (!axios.isAxiosError(error)) {
    return new ApiError('server', error instanceof Error ? error.message : 'Unexpected error');
  }
  if (!error.response) {
    return new ApiError('network', 'No connection. Check your signal and try again.');
  }
  
  const { status, data } = error.response as { status: number; data: LaravelErrorBody };
  const message = data?.message ?? 'Something went wrong. Please try again.';
  switch (status) {
    case 401:
      return new ApiError('unauthorized', message, status);
    case 403:
      return new ApiError('forbidden', message, status);
    case 404:
      return new ApiError('notFound', message, status);
    case 422: {
      const fieldErrors: Record<string, string> = {};
      for (const [k, v] of Object.entries(data?.errors ?? {})) {
        fieldErrors[k] = Array.isArray(v) ? (v[0] ?? '') : v;
      }
      return new ApiError('validation', message, status, fieldErrors);
    }
    case 429:
      return new ApiError('rateLimited', 'Too many attempts. Wait a minute and try again.', status);
    default:
      return new ApiError('server', message, status);
  }
}

/**
 * Push a 422 response's field errors into react-hook-form. Returns true when at
 * least one field matched, so the caller can fall back to a toast otherwise.
 */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fieldMap: Record<string, Path<T>> = {},
): boolean {
  if (!(error instanceof ApiError) || error.kind !== 'validation') return false;
  let matched = false;
  for (const [key, message] of Object.entries(error.fieldErrors)) {
    const field = (fieldMap[key] ?? key) as Path<T>;
    setError(field, { type: 'server', message });
    matched = true;
  }
  return matched;
}
