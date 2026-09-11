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
