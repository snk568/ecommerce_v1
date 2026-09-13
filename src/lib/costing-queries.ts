import { connectToDatabase } from '@/lib/db/mongoose';
import { Costing } from '@/lib/models/Costing';
import { Product } from '@/lib/models/Product';
import { ProductCosting } from '@/lib/models/ProductCosting';

import type { CategoryDoc } from '@/lib/models/Category';
import type { CostingDoc } from '@/lib/models/Costing';
import type { ProductCostingDoc } from '@/lib/models/ProductCosting';
import type { CostingSheet, CostingSheetProduct } from '@/types/catalog';

/** Used until the shop saves the sheet for the first time. */
const DEFAULTS = {
  periodLabel: '',
  shopLicence: 0,
  employeeSalary: 0,
  rent: 0,
  miscellaneous: 0,
  defaultProfitPercent: 40,
  wastagePercent: 0,
  rounding: 0,
};

/**
 * The whole price guide in one read.
 *
 * Every product is returned, not a page of them: overheads are split across the
 * full catalogue, so a page would compute each product's share against a
 * fraction of the stock and quietly overstate all of them. A shop with more
 * stock than this can hold has bigger problems than a slow admin page.
 */
export async function getCostingSheet(): Promise<CostingSheet> {
  await connectToDatabase();

  const [costing, products, costings] = await Promise.all([
    Costing.findById('costing').lean<CostingDoc | null>(),
    Product.find()
      .sort({ sortOrder: 1, 'name.en': 1 })
      .populate<{ category: CategoryDoc }>('category', 'name')
      .lean(),
    ProductCosting.find().lean<ProductCostingDoc[]>(),
  ]);

  const byProduct = new Map(costings.map((entry) => [String(entry.product), entry]));

  const rows: CostingSheetProduct[] = products.map((product) => {
    const entry = byProduct.get(String(product._id));

    return {
      id: String(product._id),
      name: { en: product.name.en, ta: product.name.ta },
      content: product.content ? { en: product.content.en, ta: product.content.ta } : undefined,
      categoryName: product.category
        ? { en: product.category.name.en, ta: product.category.name.ta }
        : { en: '—', ta: '—' },
      sellingPrice: product.sellingPrice,
      isActive: product.isActive,
      purchaseCost: entry?.purchaseCost ?? 0,
      transportCost: entry?.transportCost ?? 0,
      units: entry?.units ?? 0,
      profitPercent: entry?.profitPercent ?? null,
    };
  });

  return {
    periodLabel: costing?.periodLabel ?? DEFAULTS.periodLabel,
    shopLicence: costing?.shopLicence ?? DEFAULTS.shopLicence,
    employeeSalary: costing?.employeeSalary ?? DEFAULTS.employeeSalary,
    rent: costing?.rent ?? DEFAULTS.rent,
    miscellaneous: costing?.miscellaneous ?? DEFAULTS.miscellaneous,
    defaultProfitPercent: costing?.defaultProfitPercent ?? DEFAULTS.defaultProfitPercent,
    wastagePercent: costing?.wastagePercent ?? DEFAULTS.wastagePercent,
    rounding: costing?.rounding ?? DEFAULTS.rounding,
    products: rows,
  };
}
