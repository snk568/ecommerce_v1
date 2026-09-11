import { handler, ok, readJson } from '@/lib/api';
import { requireAdmin } from '@/lib/auth/guard';
import { connectToDatabase } from '@/lib/db/mongoose';
import { Product } from '@/lib/models/Product';
import { revalidateCatalogue } from '@/lib/revalidate';
import { uniqueSlug } from '@/lib/slug';
import { productInputSchema } from '@/lib/validation/product.schema';

export const runtime = 'nodejs';

export const POST = handler(async (request: Request) => {
  await requireAdmin();

  const input = productInputSchema.parse(await readJson(request));
  await connectToDatabase();

  const slug = await uniqueSlug(
    input.name.en,
    async (candidate) => (await Product.countDocuments({ slug: candidate })) > 0
  );

  const product = await Product.create({ ...input, slug });
  revalidateCatalogue();

  return ok({ id: String(product._id), slug }, 201);
});
