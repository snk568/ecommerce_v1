import { cookies } from 'next/headers';

import { fail, handler, ok, readJson } from '@/lib/api';
import { DECOY_PASSWORD_HASH, verifyPassword } from '@/lib/auth/password';
import { createSessionToken } from '@/lib/auth/session';
import { LOGIN_RATE_LIMIT, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from '@/lib/constants';
import { connectToDatabase } from '@/lib/db/mongoose';
import { Admin } from '@/lib/models/Admin';
import { checkRateLimit, resetRateLimit } from '@/lib/rate-limit';
import { getClientIp, hashIp } from '@/lib/request';
import { loginSchema } from '@/lib/validation/auth.schema';

import type { AdminDoc } from '@/lib/models/Admin';

export const runtime = 'nodejs';

export const POST = handler(async (request: Request) => {
  const { email, password } = loginSchema.parse(await readJson(request));

  // Keyed on IP and email together so one attacker cannot lock out the owner
  // by hammering their address from elsewhere.
  const key = `login:${hashIp(getClientIp(request))}:${email}`;
  const limit = await checkRateLimit(key, LOGIN_RATE_LIMIT.max, LOGIN_RATE_LIMIT.windowSeconds);

  if (!limit.allowed) {
    return fail('rateLimited', 429, { retryAfter: limit.retryAfterSeconds });
  }

  await connectToDatabase();

  const admin = await Admin.findOne({ email: email.toLowerCase(), isActive: true })
    .select('+passwordHash')
    .lean<AdminDoc | null>();

  // One message for both "no such account" and "wrong password", so the
  // response cannot be used to discover which emails exist — and the bcrypt
  // round runs either way, so neither can the time it took to answer.
  const passwordMatches = await verifyPassword(
    password,
    admin?.passwordHash ?? DECOY_PASSWORD_HASH
  );

  if (!admin || !passwordMatches) {
    return fail('invalidCredentials', 401);
  }

  await resetRateLimit(key);
  await Admin.updateOne({ _id: admin._id }, { $set: { lastLoginAt: new Date() } });

  const token = await createSessionToken({
    sub: String(admin._id),
    email: admin.email,
    name: admin.name,
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  return ok({ name: admin.name });
});
