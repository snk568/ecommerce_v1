import { SignJWT, jwtVerify } from 'jose';

import { SESSION_MAX_AGE_SECONDS } from '@/lib/constants';

export type SessionPayload = {
  sub: string;
  email: string;
  name: string;
};

/**
 * `jose` rather than a Node crypto helper because this must also run in
 * `middleware.ts`, which executes on the Edge runtime where Node's `crypto`
 * module is unavailable.
 */
function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('AUTH_SECRET must be set to at least 32 characters.');
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ email: payload.email, name: payload.name })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setIssuer('ktc')
    .setAudience('ktc-admin')
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecret());
}

/** Returns null for any token that is missing, expired, or tampered with. */
export async function verifySessionToken(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      issuer: 'ktc',
      audience: 'ktc-admin',
    });

    if (!payload.sub || typeof payload.email !== 'string' || typeof payload.name !== 'string') {
      return null;
    }

    return { sub: payload.sub, email: payload.email, name: payload.name };
  } catch {
    return null;
  }
}
