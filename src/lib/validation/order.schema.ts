import { z } from 'zod';

import { objectIdSchema, phoneSchema } from './common';

/**
 * What the browser sends. Note there is no price field anywhere: the server
 * reads the live price for every product id before saving, so a tampered
 * payload cannot change what an item costs.
 */
export const orderInputSchema = z.object({
  items: z
    .array(
      z.object({
        productId: objectIdSchema,
        quantity: z.number().int().min(1).max(999),
      })
    )
    .min(1, 'emptyCart')
    .max(100, 'tooManyItems'),
  customer: z.object({
    name: z.string().trim().min(2, 'required').max(120),
    phone: phoneSchema,
    email: z.email('invalidEmail').max(160).optional().or(z.literal('')),
    city: z.string().trim().max(120).optional(),
    address: z.string().trim().max(500).optional(),
    notes: z.string().trim().max(1000).optional(),
  }),
  locale: z.enum(['en', 'ta']).default('en'),
  /** Hidden field that only a bot fills in. */
  website: z.string().max(0, 'spam').optional(),
});

export type OrderInput = z.input<typeof orderInputSchema>;
export type OrderPayload = z.output<typeof orderInputSchema>;

export const orderStatusSchema = z.object({
  status: z.enum(['new', 'contacted', 'confirmed', 'completed', 'cancelled']),
});
