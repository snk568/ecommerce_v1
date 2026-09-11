import { randomBytes, randomInt } from 'node:crypto';

/** Unambiguous alphabet: no O/0, I/1, so numbers read correctly over a phone call. */
const READABLE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Order numbers look like `KTC-260911-A7K3`: shop initials, the date, and four
 * random characters. The shop owner reads these aloud to customers, so they are
 * short and free of characters that sound alike.
 */
export function generateOrderNumber(now: Date = new Date()): string {
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');

  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += READABLE[randomInt(READABLE.length)];
  }

  return `KTC-${yy}${mm}${dd}-${suffix}`;
}

/** Unguessable token for the public order confirmation link. */
export function accessToken(): string {
  return randomBytes(18).toString('base64url');
}

/** URL-safe random id, for anything that needs an opaque short key. */
export function objectId(size = 16): string {
  return randomBytes(size).toString('base64url').slice(0, size);
}
