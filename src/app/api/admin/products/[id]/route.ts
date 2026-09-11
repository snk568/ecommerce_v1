import { fail, handler, ok, readJson } from '@/lib/api';
import { requireAdmin } from '@/lib/auth/guard';
import { connectToDatabase } from '@/lib/db/mongoose';
import { Product } from '@/lib/models/Product';
import { deleteImage } from '@/lib/imagekit/server';
import { revalidateCatalogue } from '@/lib/revalidate';
import { productInputSchema } from '@/lib/validation/product.schema';

import type { ProductDoc } from '@/lib/models/Product';

export const runtime = 'nodejs';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handler(async (request: Request, context: Context) => {
  await requireAdmin();

  const { id } = await context.params;
  const input = productInputSchema.parse(await readJson(request));

  await connectToDatabase();

  const existing = await Product.findById(id).lean<ProductDoc | null>();
  if (!existing) return fail('notFound', 404);

  await Product.updateOne({ _id: id }, { $set: input });

  // Photos removed during this edit are no longer referenced anywhere, so
  // clear them out of ImageKit rather than paying to store orphans forever.
  const keptIds = new Set(input.images.map((image) => image.fileId));
  const removed = existing.images.filter((image) => !keptIds.has(image.fileId));
  await Promise.all(removed.map((image) => deleteImage(image.fileId).catch(logCleanupFailure)));

  revalidateCatalogue();
  return ok({ id });
});

export const DELETE = handler(async (_request: Request, context: Context) => {
  await requireAdmin();

  const { id } = await context.params;
  await connectToDatabase();

  const deleted = await Product.findByIdAndDelete(id).lean<ProductDoc | null>();
  if (!deleted) return fail('notFound', 404);

  await Promise.all(
    deleted.images.map((image) => deleteImage(image.fileId).catch(logCleanupFailure))
  );

  revalidateCatalogue();
  return ok({ deleted: true });
});

/** A failed cleanup costs a few bytes of storage; it must not fail the edit. */
function logCleanupFailure(error: unknown) {
  console.error('[imagekit] could not delete orphaned image', error);
}
