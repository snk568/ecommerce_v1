import { connectToDatabase } from '@/lib/db/mongoose';
import { RateLimit } from '@/lib/models/RateLimit';

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

/**
 * Fixed-window counter stored in Mongo.
 *
 * The first write of a window sets `expiresAt`; the TTL index removes the
 * document once the window closes, so nothing needs sweeping.
 */
export async function checkRateLimit(
  key: string,
  max: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  await connectToDatabase();

  const now = new Date();

  // Increment only while the current window is still open. A document whose
  // window has closed but which the TTL monitor has not yet reaped will not
  // match, so it gets replaced below rather than counted.
  const existing = await RateLimit.findOneAndUpdate(
    { _id: key, expiresAt: { $gt: now } },
    { $inc: { count: 1 } },
    { returnDocument: 'after' }
  ).lean();

  if (!existing) {
    const expiresAt = new Date(now.getTime() + windowSeconds * 1000);
    await RateLimit.updateOne({ _id: key }, { $set: { count: 1, expiresAt } }, { upsert: true });
    return { allowed: true, remaining: max - 1, retryAfterSeconds: 0 };
  }

  const allowed = existing.count <= max;
  const retryAfterSeconds = allowed
    ? 0
    : Math.max(1, Math.ceil((existing.expiresAt.getTime() - now.getTime()) / 1000));

  return {
    allowed,
    remaining: Math.max(0, max - existing.count),
    retryAfterSeconds,
  };
}

/** Clears a window early — used after a successful login. */
export async function resetRateLimit(key: string): Promise<void> {
  await connectToDatabase();
  await RateLimit.deleteOne({ _id: key });
}
