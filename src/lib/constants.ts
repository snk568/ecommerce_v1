/**
 * The shop's clock.
 *
 * Everything a human reads — enquiry timestamps, the date inside an order
 * number — must be in the shop's own time, not the server's. Vercel runs in
 * UTC, so without this an order taken at 2am in Thuraiyur is filed under the
 * previous day and shown at the wrong hour.
 *
 * Overridable for a shop in another timezone; IST is the default because this
 * one is in Tamil Nadu.
 */
export const SHOP_TIME_ZONE = process.env.NEXT_PUBLIC_SHOP_TIME_ZONE || 'Asia/Kolkata';

export const LOCALES = ['en', 'ta'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export const ORDER_STATUSES = [
  'new',
  'contacted',
  'confirmed',
  'completed',
  'cancelled',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Upload limits, enforced in the browser before anything is sent to ImageKit. */
export const MAX_IMAGES_PER_PRODUCT = 4;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGE_DIMENSION = 1600;
export const ALLOWED_UPLOAD_TYPES = ['image/webp'] as const;

/** Rate limits. */
export const ORDER_RATE_LIMIT = { max: 5, windowSeconds: 60 * 60 };
export const LOGIN_RATE_LIMIT = { max: 5, windowSeconds: 15 * 60 };

export const SESSION_COOKIE = 'ktc_session';
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

export const CART_STORAGE_KEY = 'ktc-cart-v1';
