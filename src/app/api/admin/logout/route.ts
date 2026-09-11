import { cookies } from 'next/headers';

import { handler, ok } from '@/lib/api';
import { SESSION_COOKIE } from '@/lib/constants';

export const runtime = 'nodejs';

export const POST = handler(async () => {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  return ok({ signedOut: true });
});
