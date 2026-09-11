import { z } from 'zod';

export const loginSchema = z.object({
  email: z.email('invalidEmail').max(160),
  password: z.string().min(1, 'required').max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;

/**
 * Applied when an account is created by the CLI script. Deliberately stricter
 * than the login check — there is exactly one chance to set a good password and
 * this account can edit the whole catalogue.
 */
export const newPasswordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .max(200)
  .refine((value) => /[a-z]/.test(value), 'Password needs a lowercase letter')
  .refine((value) => /[A-Z]/.test(value), 'Password needs an uppercase letter')
  .refine((value) => /\d/.test(value), 'Password needs a number');
