import { cookies } from 'next/headers';

import { SESSION_COOKIE } from '@/lib/constants';

import { verifySessionToken } from './session';

import type { SessionPayload } from './session';

/** Reads the current admin session, or null when signed out. */
export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

/**
 * Thrown by `requireAdmin` and converted to a 401 by the API error handler.
 * Route handlers therefore read as a straight line with no auth branching.
 */
export class UnauthorizedError extends Error {
  constructor() {
    super('Not signed in');
    this.name = 'UnauthorizedError';
  }
}

export async function requireAdmin(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) throw new UnauthorizedError();
  return session;
}
