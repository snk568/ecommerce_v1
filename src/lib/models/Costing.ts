import { Schema, model, models } from 'mongoose';

import type { Model } from 'mongoose';

/**
 * A single document, always with `_id: 'costing'`.
 *
 * Deliberately *not* part of `Settings`. `getSettings` spreads its whole
 * document into the value handed to the storefront layout, so anything added
 * there is rendered into the page every visitor loads. Rent, wages and margins
 * belong to the shop alone, and this collection is never read outside the admin
 * panel.
 */
export type CostingDoc = {
  _id: string;
  /** Free text naming the period these figures cover, e.g. "Diwali 2026". */
  periodLabel?: string;
  /** Paise. */
  shopLicence: number;
  /** Paise. */
  employeeSalary: number;
  /** Paise. */
  rent: number;
  /** Paise. */
  miscellaneous: number;
  /** Markup applied to any product without an override of its own. */
  defaultProfitPercent: number;
  /** Percent of stock expected to be lost before it can be sold. */
  wastagePercent: number;
  /** Rupees the suggested price is rounded to. Zero leaves it exact. */
  rounding: number;
  updatedAt: Date;
};

const costingSchema = new Schema<CostingDoc>(
  {
    _id: { type: String, default: 'costing' },
    periodLabel: { type: String, trim: true },
    shopLicence: { type: Number, default: 0, min: 0 },
    employeeSalary: { type: Number, default: 0, min: 0 },
    rent: { type: Number, default: 0, min: 0 },
    miscellaneous: { type: Number, default: 0, min: 0 },
    defaultProfitPercent: { type: Number, default: 40, min: 0 },
    wastagePercent: { type: Number, default: 0, min: 0, max: 99 },
    rounding: { type: Number, default: 0, min: 0 },
  },
  { timestamps: { createdAt: false, updatedAt: true }, strict: true, _id: false }
);

export const Costing: Model<CostingDoc> =
  (models.Costing as Model<CostingDoc>) ?? model<CostingDoc>('Costing', costingSchema);
