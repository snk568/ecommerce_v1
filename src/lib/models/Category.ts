import { Schema, model, models } from 'mongoose';

import { imageSchema, localizedSchema } from './shared';

import type { Localized, StoredImage } from '@/lib/db/types';
import type { Model, Types } from 'mongoose';

export type CategoryDoc = {
  _id: Types.ObjectId;
  name: Localized;
  slug: string;
  description?: Localized;
  image?: StoredImage;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

const categorySchema = new Schema<CategoryDoc>(
  {
    name: { type: localizedSchema, required: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: localizedSchema },
    image: { type: imageSchema },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, strict: true }
);

// Drives the storefront filter bar, which always reads active categories in order.
categorySchema.index({ isActive: 1, sortOrder: 1 });

export const Category: Model<CategoryDoc> =
  (models.Category as Model<CategoryDoc>) ?? model<CategoryDoc>('Category', categorySchema);
