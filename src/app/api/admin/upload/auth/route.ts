import { handler, ok } from '@/lib/api';
import { requireAdmin } from '@/lib/auth/guard';
import { createUploadAuth } from '@/lib/imagekit/server';

export const runtime = 'nodejs';

/**
 * Short-lived signature that lets the admin's browser upload straight to
 * ImageKit. Guarded, so only a signed-in admin can ever obtain one.
 */
export const POST = handler(async () => {
  await requireAdmin();
  return ok({ ...createUploadAuth() });
});
