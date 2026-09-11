import { handler, ok, readJson } from '@/lib/api';
import { requireAdmin } from '@/lib/auth/guard';
import { deleteImage } from '@/lib/imagekit/server';
import { deleteImageSchema } from '@/lib/validation/upload.schema';

export const runtime = 'nodejs';

/** Removes a photo the admin discarded, or one replaced during an edit. */
export const DELETE = handler(async (request: Request) => {
  await requireAdmin();

  const { fileId } = deleteImageSchema.parse(await readJson(request));
  await deleteImage(fileId);

  return ok({ deleted: true });
});
