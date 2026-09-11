import { z } from 'zod';

import { imageSchema, localizedSchema, optionalLocalizedSchema } from './common';

export const categoryInputSchema = z.object({
  name: localizedSchema,
  description: optionalLocalizedSchema,
  // Normalised to undefined so the Mongoose document simply omits the field
  // rather than storing an explicit null.
  image: imageSchema.nullish().transform((value) => value ?? undefined),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export type CategoryInput = z.input<typeof categoryInputSchema>;
export type CategoryPayload = z.output<typeof categoryInputSchema>;
