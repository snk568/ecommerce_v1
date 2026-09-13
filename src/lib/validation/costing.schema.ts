import { z } from 'zod';

import { objectIdSchema, rupeesSchema } from './common';

/**
 * A markup, not a margin: 40 means "add 40% to what the item landed at". It can
 * legitimately exceed 100 — doubling a price is a 100% markup — so the ceiling
 * is there only to catch a slipped decimal point.
 */
const markupSchema = z.number({ error: 'required' }).min(0, 'nonNegative').max(1000, 'tooLarge');

/** The rounding steps the sheet offers. Anything else is a tampered payload. */
const ROUNDING_STEPS: number[] = [0, 1, 5, 10];

export const costingProductSchema = z.object({
  productId: objectIdSchema,
  purchaseCost: rupeesSchema,
  transportCost: rupeesSchema,
  /** Saleable units in the lot. Zero is allowed: the row is simply not costed yet. */
  units: z.number({ error: 'required' }).int('invalidUnits').min(0).max(1_000_000, 'tooLarge'),
  profitPercent: markupSchema.nullish(),
});

export const costingInputSchema = z.object({
  periodLabel: z.string().trim().max(80).optional().or(z.literal('')),
  shopLicence: rupeesSchema,
  employeeSalary: rupeesSchema,
  rent: rupeesSchema,
  miscellaneous: rupeesSchema,
  defaultProfitPercent: markupSchema,
  wastagePercent: z.number({ error: 'required' }).min(0, 'nonNegative').max(99, 'tooLarge'),
  /** Rupees to round a suggested price to. Only the steps a shop actually prices in. */
  rounding: z
    .number({ error: 'required' })
    .refine((value) => ROUNDING_STEPS.includes(value), 'invalidRounding'),
  products: z.array(costingProductSchema).max(2000, 'tooManyItems'),
});

export type CostingPayload = z.output<typeof costingInputSchema>;
