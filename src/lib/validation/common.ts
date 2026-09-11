import { z } from 'zod';

/** Both languages required, matching the Mongoose schemas. */
export const localizedSchema = z.object({
  en: z.string().trim().min(1, 'required').max(200),
  ta: z.string().trim().min(1, 'required').max(200),
});

export const localizedTextSchema = z.object({
  en: z.string().trim().min(1, 'required').max(2000),
  ta: z.string().trim().min(1, 'required').max(2000),
});

export const optionalLocalizedSchema = localizedSchema.optional();

export const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'invalidId');

/**
 * Indian mobile numbers: ten digits beginning 6-9, with an optional +91 or 0
 * prefix that customers type out of habit. Stored normalised to ten digits.
 */
export const phoneSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s\-()]/g, ''))
  .refine((value) => /^(?:\+?91|0)?[6-9]\d{9}$/.test(value), 'invalidPhone')
  .transform((value) => value.replace(/^(?:\+?91|0)/, ''));

/** Rupees in, paise out. Admin forms and public payloads both speak rupees. */
export const rupeesSchema = z
  .number({ error: 'required' })
  .nonnegative('nonNegative')
  .max(10_000_000, 'tooLarge')
  .transform((rupees) => Math.round(rupees * 100));

export const optionalRupeesSchema = z
  .number()
  .nonnegative('nonNegative')
  .max(10_000_000, 'tooLarge')
  .nullish()
  .transform((rupees) => (typeof rupees === 'number' ? Math.round(rupees * 100) : null));

export const imageSchema = z.object({
  fileId: z.string().min(1).max(64),
  filePath: z.string().min(1).max(512),
  url: z.url(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});
