import { Schema, model, models } from 'mongoose';

import type { Model, Types } from 'mongoose';

/**
 * What one lot of a product cost to get onto the shelf.
 *
 * A separate collection rather than fields on `Product` for two reasons: the
 * catalogue's hot path reads products on every storefront request and has no
 * use for any of this, and keeping purchase prices out of that document means
 * no future query can leak them into a public payload by forgetting to project
 * them away.
 */
export type ProductCostingDoc = {
  _id: Types.ObjectId;
  product: Types.ObjectId;
  /** Paise paid for the whole lot. */
  purchaseCost: number;
  /** Paise of freight for that lot. */
  transportCost: number;
  /**
   * Saleable units in the lot — the unit `sellingPrice` is quoted for. A lot of
   * 100 boxes sold by the box is 100, not the number of crackers inside them.
   */
  units: number;
  /** Markup override. Null falls back to the sheet default. */
  profitPercent?: number | null;
  createdAt: Date;
  updatedAt: Date;
};

const productCostingSchema = new Schema<ProductCostingDoc>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, unique: true },
    purchaseCost: { type: Number, default: 0, min: 0 },
    transportCost: { type: Number, default: 0, min: 0 },
    units: { type: Number, default: 0, min: 0 },
    profitPercent: { type: Number, min: 0, default: null },
  },
  { timestamps: true, strict: true }
);

export const ProductCosting: Model<ProductCostingDoc> =
  (models.ProductCosting as Model<ProductCostingDoc>) ??
  model<ProductCostingDoc>('ProductCosting', productCostingSchema);
