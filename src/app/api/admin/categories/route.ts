import { handler, ok, readJson } from '@/lib/api';
import { requireAdmin } from '@/lib/auth/guard';
import { connectToDatabase } from '@/lib/db/mongoose';
import { Category } from '@/lib/models/Category';
import { revalidateCatalogue } from '@/lib/revalidate';
import { uniqueSlug } from '@/lib/slug';
import { categoryInputSchema } from '@/lib/validation/category.schema';

export const runtime = 'nodejs';

export const POST = handler(async (request: Request) => {
  await requireAdmin();

  const input = categoryInputSchema.parse(await readJson(request));
  await connectToDatabase();

  const slug = await uniqueSlug(
    input.name.en,
    async (candidate) => (await Category.countDocuments({ slug: candidate })) > 0
  );

  const category = await Category.create({ ...input, slug });
  revalidateCatalogue();

  return ok({ id: String(category._id), slug }, 201);
});
