import { createHash } from 'node:crypto';

/**
 * Best-effort client IP. Behind Vercel `x-forwarded-for` is trustworthy because
 * the platform rewrites it; on other hosts it is only as good as the proxy in
 * front.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() ?? 'unknown';
}

/**
 * IP addresses are personal data and the shop has no use for the raw value —
 * only for telling two submissions apart. Hashing with a server-side secret
 * keeps rate limiting and abuse review working without storing the address.
 */
export function hashIp(ip: string): string {
  const secret = process.env.AUTH_SECRET ?? 'ktc-fallback-salt';
  return createHash('sha256').update(`${secret}:${ip}`).digest('hex').slice(0, 32);
}
