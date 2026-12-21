import { z } from 'zod';

import { t } from '@/i18n';
import { isPhMobile } from '@/lib/phone';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Email or PH mobile. */
export const identifierSchema = z
  .string()
  .trim()
  .min(1, { error: () => t('validation.required') })
  .refine((v) => EMAIL_RE.test(v) || isPhMobile(v), { error: () => t('validation.identifier') });

export const loginSchema = z.object({
  identifier: identifierSchema,
  password: z.string().min(1, { error: () => t('validation.required') }),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    role: z.enum(['resident', 'donor'], { error: () => t('validation.role') }),
    // Donor only: giving as a person or for an organization/business.
    donorType: z.enum(['individual', 'organization']).optional(),
    organizationName: z.string().trim().optional(),
    fullName: z
      .string()
      .trim()
      .min(3, { error: () => t('validation.fullName') })
      .refine((v) => v.split(/\s+/).length >= 2, { error: () => t('validation.fullName') }),
    mobile: z
      .string()
      .trim()
      .refine(isPhMobile, { error: () => t('validation.mobile') }),
    email: z
      .string()
      .trim()
      .refine((v) => v === '' || EMAIL_RE.test(v), { error: () => t('validation.email') })
      .optional(),
    barangayId: z
      .string({ error: () => t('validation.barangay') })
      .min(1, { error: () => t('validation.barangay') }),
    purokId: z.string().optional(),
    address: z.string().trim().optional(),
    // Resident only: household size helps the purok prioritise relief.
    householdMembers: z.number().int().max(50).optional(),
    vulnerableMembers: z.number().int().min(0).max(50).optional(),
    prefersSms: z.boolean().optional(),
    password: z.string().min(8, { error: () => t('validation.passwordMin') }),
    confirmPassword: z.string().min(1, { error: () => t('validation.required') }),
    consent: z.boolean().refine((v) => v, { error: () => t('validation.consent') }),
  })
  .superRefine((v, ctx) => {
    if (v.confirmPassword && v.confirmPassword !== v.password) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: t('validation.passwordMatch'),
      });
    }
    // Each role has its own requirements; the other role's fields are ignored.
    if (v.role === 'resident') {
      if (!v.purokId)
        ctx.addIssue({ code: 'custom', path: ['purokId'], message: t('validation.purok') });
      if (!v.address || v.address.length < 3) {
        ctx.addIssue({ code: 'custom', path: ['address'], message: t('validation.address') });
      }
      if (!v.householdMembers || v.householdMembers < 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['householdMembers'],
          message: t('validation.members'),
        });
      } else if ((v.vulnerableMembers ?? 0) > v.householdMembers) {
        ctx.addIssue({
          code: 'custom',
          path: ['vulnerableMembers'],
          message: t('validation.vulnerable'),
        });
      }
    }
    if (v.role === 'donor') {
      if (v.donorType === 'organization' && !v.email) {
        ctx.addIssue({ code: 'custom', path: ['email'], message: t('validation.orgEmail') });
      }
      if (!v.donorType)
        ctx.addIssue({ code: 'custom', path: ['donorType'], message: t('validation.donorType') });
      if (v.donorType === 'organization' && (v.organizationName ?? '').length < 2) {
        ctx.addIssue({
          code: 'custom',
          path: ['organizationName'],
          message: t('validation.organizationName'),
        });
      }
    }
  });
export type RegisterInput = z.infer<typeof registerSchema>;

/** Registration is split into three steps; each validates only its own fields. */
export const REGISTER_STEPS = [
  {
    key: 'personal',
    fields: ['role', 'donorType', 'organizationName', 'fullName', 'mobile', 'email'],
  },
  {
    key: 'location',
    fields: [
      'barangayId',
      'purokId',
      'address',
      'householdMembers',
      'vulnerableMembers',
      'prefersSms',
    ],
  },
  { key: 'security', fields: ['password', 'confirmPassword', 'consent'] },
] as const satisfies readonly { key: string; fields: readonly (keyof RegisterInput)[] }[];

/** 0-based step that owns `field`, or -1 if no step shows it. */
export function registerStepOf(field: string): number {
  return REGISTER_STEPS.findIndex((s) => (s.fields as readonly string[]).includes(field));
}

export const forgotSchema = z.object({ identifier: identifierSchema });
export type ForgotInput = z.infer<typeof forgotSchema>;

export type PasswordStrength = 0 | 1 | 2 | 3 | 4;

/** 0 = empty, 1 weak … 4 strong. Length plus character variety. */
export function passwordStrength(pw: string): PasswordStrength {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.max(1, Math.min(4, score)) as PasswordStrength;
}
