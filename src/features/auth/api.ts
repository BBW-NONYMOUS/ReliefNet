import { toE164 } from '@/lib/phone';
import { api } from '@/services/api';
import type { Barangay, User } from '@/types/domain';

import type { ForgotInput, LoginInput, RegisterInput } from './schemas';

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken?: string;
}

/**
 * A resident's account is created but cannot sign in until an Admin or their
 * Purok President approves it, so the server returns no tokens.
 */
export interface PendingRegistration {
  pendingApproval: true;
  message: string;
}

export type RegisterResponse = AuthResponse | PendingRegistration;

export function isPendingRegistration(res: RegisterResponse): res is PendingRegistration {
  return 'pendingApproval' in res && res.pendingApproval === true;
}

type Wrapped<T> = { data: T };

const EMAIL_RE = /@/;

export async function login(input: LoginInput): Promise<AuthResponse> {
  const identifier = EMAIL_RE.test(input.identifier)
    ? input.identifier.trim()
    : toE164(input.identifier);
  const { data } = await api.post<Wrapped<AuthResponse>>('/auth/login', {
    identifier,
    password: input.password,
  });
  return data.data;
}

export async function register(input: RegisterInput): Promise<RegisterResponse> {
  const {
    consent: _consent,
    confirmPassword: _confirm,
    donorType,
    organizationName,
    householdMembers,
    vulnerableMembers,
    prefersSms,
    ...rest
  } = input;
  const roleDetails =
    input.role === 'resident'
      ? {
          householdMembers,
          vulnerableMembers: vulnerableMembers ?? 0,
          prefersSms: Boolean(prefersSms),
        }
      : {
          donorType: donorType ?? 'individual',
          organizationName: donorType === 'organization' ? organizationName?.trim() : undefined,
        };
  const body = {
    ...rest,
    ...roleDetails,
    mobile: toE164(input.mobile),
    email: input.email || undefined,
    purokId: input.role === 'resident' ? input.purokId : undefined,
    address: input.role === 'resident' ? input.address : input.address || undefined,
    privacyConsentAt: new Date().toISOString(),
  };
  const { data } = await api.post<Wrapped<RegisterResponse>>('/auth/register', body);
  return data.data;
}

export async function loginWithGoogle(idToken: string): Promise<AuthResponse> {
  const { data } = await api.post<Wrapped<AuthResponse>>('/auth/google', { idToken });
  return data.data;
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout');
}

export async function requestPasswordReset(input: ForgotInput): Promise<void> {
  await api.post('/auth/forgot-password', input);
}

export async function fetchMe(): Promise<User> {
  const { data } = await api.get<Wrapped<User>>('/me');
  return data.data;
}

export async function updateMe(patch: Partial<User>): Promise<User> {
  const { data } = await api.patch<Wrapped<User>>('/me', patch);
  return data.data;
}

export async function fetchLocations(): Promise<Barangay[]> {
  const { data } = await api.get<Wrapped<Barangay[]>>('/locations');
  return data.data;
}
