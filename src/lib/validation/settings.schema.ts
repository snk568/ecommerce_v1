import { z } from 'zod';

import { localizedSchema, optionalRupeesSchema } from './common';

export const settingsInputSchema = z.object({
  shopName: localizedSchema,
  tagline: localizedSchema.optional(),
  whatsappNumber: z
    .string()
    .trim()
    .transform((value) => value.replace(/\D/g, ''))
    .refine((value) => value.length >= 10 && value.length <= 15, 'invalidWhatsapp'),
  phone: z.string().trim().max(20).optional(),
  adminEmails: z.array(z.email('invalidEmail')).max(5),
  address: localizedSchema.optional(),
  city: localizedSchema.optional(),
  minOrderValue: optionalRupeesSchema,
  announcement: localizedSchema.optional(),
  announcementActive: z.boolean().default(false),
  businessHours: localizedSchema.optional(),
  instagramUrl: z.url().optional().or(z.literal('')),
  facebookUrl: z.url().optional().or(z.literal('')),
  mapUrl: z.url().optional().or(z.literal('')),
});

export type SettingsInput = z.input<typeof settingsInputSchema>;
export type SettingsPayload = z.output<typeof settingsInputSchema>;
