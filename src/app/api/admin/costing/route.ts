import { handler, ok, readJson } from '@/lib/api';
import { requireAdmin } from '@/lib/auth/guard';
import { connectToDatabase } from '@/lib/db/mongoose';
import { Costing } from '@/lib/models/Costing';
import { ProductCosting } from '@/lib/models/ProductCosting';
import { costingInputSchema } from '@/lib/validation/costing.schema';

export const runtime = 'nodejs';

/**
 * Saves the whole price guide in one request.
 *
 * Row by row would be the smaller endpoint, but changing the rent re-prices
 * every product at once — so the sheet is edited as a whole and saved as a
 * whole, and a half-applied save is not a state the shop can end up in.
 *
 * Note the absence of `revalidateCatalogue()`. Nothing here touches a live
 * price; the guide only ever says what a price *could* be.
 */
export const PUT = handler(async (request: Request) => {
  await requireAdmin();

  const { products, periodLabel, ...overheads } = costingInputSchema.parse(await readJson(request));

  await connectToDatabase();

  await Costing.updateOne(
    { _id: 'costing' },
    { $set: { ...overheads, periodLabel: periodLabel?.trim() ?? '' } },
    { upsert: true }
  );

  if (products.length > 0) {
    await ProductCosting.bulkWrite(
      products.map((row) => ({
        updateOne: {
          filter: { product: row.productId },
          update: {
            $set: {
              purchaseCost: row.purchaseCost,
              transportCost: row.transportCost,
              units: row.units,
              profitPercent: row.profitPercent ?? null,
            },
          },
          upsert: true,
        },
      }))
    );
  }

  return ok({ saved: true });
});
