import bcrypt from 'bcryptjs';

/**
 * Cost 12 — roughly 250ms on the hardware Vercel runs. High enough to make
 * offline cracking expensive, low enough that a login does not time out.
 */
const COST = 12;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, COST);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/**
 * Compared against when no account matched, so that branch costs a full bcrypt
 * round like every other one.
 *
 * Without it a login for an address with no account skips bcrypt entirely and
 * answers in milliseconds, while a wrong password for a real account takes the
 * ~250ms the cost factor buys. The 401 body is identical either way, but that
 * gap is plainly visible over the network and answers the only question an
 * attacker has: which addresses exist. The value is a hash of throwaway random
 * bytes, so no password can ever match it.
 */
export const DECOY_PASSWORD_HASH = '$2b$12$eV8wIAHYeXilNRqHgp/B.uGF5I9C8h8qXVPtBqNHLDbPQDb3bb./G';
