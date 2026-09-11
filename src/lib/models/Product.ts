import { Schema, model, models } from 'mongoose';

import { imageSchema, localizedSchema, localizedTextSchema } from './shared';

import type { Localized, StoredImage } from '@/lib/db/types';
import type { Model, Types } from 'mongoose';

export type ProductDoc = {
  _id: Types.ObjectId;
  name: Localized;
  slug: string;
  description?: Localized;
  category: Types.ObjectId;
  /** Paise. The only price a product must have. */
  sellingPrice: number;
  /** Paise. Optional — when absent the card shows a single plain price. */
  factoryPrice?: number | null;
  /** Optional override; derived from the two prices when left blank. */
  discountPercent?: number | null;
  /** Free text such as "1 box (10 pieces)". Shown in the price list column. */
  content?: Localized;
  images: StoredImage[];
  inStock: boolean;
  isFeatured: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

const productSchema = new Schema<ProductDoc>(
  {
    name: { type: localizedSchema, required: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: localizedTextSchema },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    sellingPrice: { type: Number, required: true, min: 0 },
    factoryPrice: { type: Number, min: 0, default: null },
    discountPercent: { type: Number, min: 0, max: 100, default: null },
    content: { type: localizedSchema },
    images: { type: [imageSchema], default: [] },
    inStock: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, strict: true }
);

// The catalogue's hot path: active products in one category, in display order.
productSchema.index({ category: 1, isActive: 1, sortOrder: 1 });
productSchema.index({ isActive: 1, isFeatured: -1, sortOrder: 1 });
// Search covers both scripts so a Tamil query finds a Tamil name.
productSchema.index({ 'name.en': 'text', 'name.ta': 'text' });

export const Product: Model<ProductDoc> =
  (models.Product as Model<ProductDoc>) ?? model<ProductDoc>('Product', productSchema);
