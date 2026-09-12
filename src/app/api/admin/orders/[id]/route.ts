import { fail, handler, ok, readJson } from '@/lib/api';
import { requireAdmin } from '@/lib/auth/guard';
import { connectToDatabase } from '@/lib/db/mongoose';
import { Order } from '@/lib/models/Order';
import { orderStatusSchema } from '@/lib/validation/order.schema';

export const runtime = 'nodejs';

export const PATCH = handler(async (request: Request, context: { params: Promise<{ id: string }> }) => {
  await requireAdmin();

  const { id } = await context.params;
  const { status } = orderStatusSchema.parse(await readJson(request));

  await connectToDatabase();

  const updated = await Order.findByIdAndUpdate(id, { $set: { status } }, { returnDocument: 'after' });
  if (!updated) return fail('notFound', 404);

  return ok({ id, status });
});
