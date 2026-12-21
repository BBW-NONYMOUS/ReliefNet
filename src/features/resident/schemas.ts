import { z } from 'zod';

import { t } from '@/i18n';
import { INCIDENT_TYPES, REQUEST_CATEGORIES, URGENCIES } from '@/types/domain';

export const reportSchema = z.object({
  type: z.enum(INCIDENT_TYPES, { error: () => t('validation.incidentType') }),
  photos: z
    .array(z.object({ uri: z.string(), width: z.number(), height: z.number() }))
    .min(1, { error: () => t('validation.photos') })
    .max(5),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  locationLabel: z
    .string()
    .trim()
    .min(3, { error: () => t('validation.location') }),
  purokId: z.string().min(1, { error: () => t('validation.purok') }),
  householdsAffected: z
    .number({ error: () => t('validation.households') })
    .int()
    .min(1, { error: () => t('validation.households') })
    .max(5000),
  description: z
    .string()
    .trim()
    .min(20, { error: () => t('validation.description') })
    .max(2000),
});
export type ReportForm = z.infer<typeof reportSchema>;

export const requestSchema = z
  .object({
    category: z.enum(REQUEST_CATEGORIES, { error: () => t('validation.category') }),
    urgency: z.enum(URGENCIES),
    householdMembers: z
      .number()
      .int()
      .min(1, { error: () => t('validation.members') })
      .max(50),
    vulnerableMembers: z.number().int().min(0).max(50),
    details: z.string().trim().max(1000),
    incidentId: z.string().nullable(),
  })
  .refine((v) => v.vulnerableMembers <= v.householdMembers, {
    path: ['vulnerableMembers'],
    error: () => t('validation.vulnerable'),
  });
export type RequestForm = z.infer<typeof requestSchema>;
