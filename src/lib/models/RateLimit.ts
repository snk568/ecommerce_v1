import { Schema, model, models } from 'mongoose';

import type { Model } from 'mongoose';

export type RateLimitDoc = {
  _id: string;
  count: number;
  expiresAt: Date;
};

/**
 * Rate limiting backed by a TTL index.
 *
 * Serverless instances do not share memory, so an in-process counter would
 * reset every cold start and let an attacker simply keep reconnecting. Mongo is
 * already a dependency here; adding Redis for two counters would not be worth
 * the extra service to operate.
 */
const rateLimitSchema = new Schema<RateLimitDoc>(
  {
    _id: { type: String, required: true },
    count: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false, _id: false }
);

rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimit: Model<RateLimitDoc> =
  (models.RateLimit as Model<RateLimitDoc>) ?? model<RateLimitDoc>('RateLimit', rateLimitSchema);
