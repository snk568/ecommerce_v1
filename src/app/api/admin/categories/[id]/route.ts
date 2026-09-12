import { fail, handler, ok, readJson } from '@/lib/api';
import { requireAdmin } from '@/lib/auth/guard';
import { connectToDatabase } from '@/lib/db/mongoose';
import { Category } from '@/lib/models/Category';
import { Product } from '@/lib/models/Product';
import { revalidateCatalogue } from '@/lib/revalidate';
import { categoryInputSchema } from '@/lib/validation/category.schema';

export const runtime = 'nodejs';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handler(async (request: Request, context: Context) => {
  await requireAdmin();

  const { id } = await context.params;
  const input = categoryInputSchema.parse(await readJson(request));

  await connectToDatabase();

  // The slug stays put on rename: existing links, including ones already sent
  // to customers on WhatsApp, must keep working.
  const updated = await Category.findByIdAndUpdate(id, { $set: input }, { returnDocument: 'after' });
  if (!updated) return fail('notFound', 404);

  revalidateCatalogue();
  return ok({ id: String(updated._id) });
});

export const DELETE = handler(async (_request: Request, context: Context) => {
  await requireAdmin();

  const { id } = await context.params;
  await connectToDatabase();

  // Deleting a category out from under its products would leave them
  // unreachable and break their cards, so this is refused with a count the
  // admin UI can explain.
  const inUse = await Product.countDocuments({ category: id });
  if (inUse > 0) return fail('categoryInUse', 409, { count: inUse });

  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) return fail('notFound', 404);

  revalidateCatalogue();
  return ok({ deleted: true });
});
