import { handler, ok, readJson } from '@/lib/api';
import { requireAdmin } from '@/lib/auth/guard';
import { connectToDatabase } from '@/lib/db/mongoose';
import { Settings } from '@/lib/models/Settings';
import { revalidateCatalogue } from '@/lib/revalidate';
import { settingsInputSchema } from '@/lib/validation/settings.schema';

export const runtime = 'nodejs';

export const PUT = handler(async (request: Request) => {
  await requireAdmin();

  const input = settingsInputSchema.parse(await readJson(request));
  await connectToDatabase();

  await Settings.updateOne(
    { _id: 'settings' },
    { $set: { ...input, minOrderValue: input.minOrderValue ?? 0 } },
    { upsert: true }
  );

  revalidateCatalogue();
  return ok({ saved: true });
});
