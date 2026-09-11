import { randomBytes, randomInt } from 'node:crypto';

import { SHOP_TIME_ZONE } from '@/lib/constants';

/** Unambiguous alphabet: no O/0, I/1, so numbers read correctly over a phone call. */
const READABLE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Built once: constructing a formatter per order is needless work. */
const SHOP_DATE = new Intl.DateTimeFormat('en-GB', {
  timeZone: SHOP_TIME_ZONE,
  year: '2-digit',
  month: '2-digit',
  day: '2-digit',
});

/** `yymmdd` on the shop's calendar, whatever timezone the server runs in. */
function shopDateStamp(now: Date): string {
  const parts = Object.fromEntries(
    SHOP_DATE.formatToParts(now).map((part) => [part.type, part.value])
  );
  return `${parts.year}${parts.month}${parts.day}`;
}

/**
 * Order numbers look like `KTC-260911-A7K3`: shop initials, the date, and four
 * random characters. The shop owner reads these aloud to customers, so they are
 * short and free of characters that sound alike.
 *
 * The date is the shop's, not the server's. Using the server's meant an order
 * placed after 5:30am IST got one date and one placed at 2am got the previous
 * one — the same night filed under two dates, depending only on where the code
 * happened to run.
 */
export function generateOrderNumber(now: Date = new Date()): string {

  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += READABLE[randomInt(READABLE.length)];
  }

  return `KTC-${shopDateStamp(now)}-${suffix}`;
}

/** Unguessable token for the public order confirmation link. */
export function accessToken(): string {
  return randomBytes(18).toString('base64url');
}

/** URL-safe random id, for anything that needs an opaque short key. */
export function objectId(size = 16): string {
  return randomBytes(size).toString('base64url').slice(0, size);
}
