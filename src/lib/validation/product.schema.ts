import { z } from 'zod';

import { MAX_IMAGES_PER_PRODUCT } from '@/lib/constants';

import {
  imageSchema,
  localizedSchema,
  localizedTextSchema,
  objectIdSchema,
  optionalRupeesSchema,
  rupeesSchema,
} from './common';

export const productInputSchema = z
  .object({
    name: localizedSchema,
    description: localizedTextSchema.optional(),
    category: objectIdSchema,
    sellingPrice: rupeesSchema,
    factoryPrice: optionalRupeesSchema,
    discountPercent: z.number().int().min(0).max(100).nullish(),
    content: localizedSchema.optional(),
    images: z.array(imageSchema).max(MAX_IMAGES_PER_PRODUCT).default([]),
    inStock: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    sortOrder: z.number().int().min(0).max(9999).default(0),
    isActive: z.boolean().default(true),
  })
  /**
   * Factory price is optional, but a factory price below the selling price
   * would render as a struck-through number smaller than the one beside it.
   * Reject it at the form rather than let it reach a customer's screen.
   */
  .refine(
    (value) => value.factoryPrice === null || value.factoryPrice >= value.sellingPrice,
    { path: ['factoryPrice'], error: 'factoryBelowSelling' }
  );

export type ProductInput = z.input<typeof productInputSchema>;
export type ProductPayload = z.output<typeof productInputSchema>;

export const reorderSchema = z.object({
  ids: z.array(objectIdSchema).max(500),
});
