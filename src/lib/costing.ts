/**
 * Landing cost and selling price arithmetic.
 *
 * Kept pure and free of database or environment access so the sheet can
 * recalculate in the browser as the shop owner types, and so the arithmetic can
 * be tested directly rather than through a page.
 *
 * Every amount is paise, like the rest of the codebase.
 */

export type Overheads = {
  /** Paise. The shop's licence fee for the period. */
  shopLicence: number;
  /** Paise. Wages for the period. */
  employeeSalary: number;
  /** Paise. Rent for the period. */
  rent: number;
  /** Paise. Anything else: power, packing, printing. */
  miscellaneous: number;
};

export type CostingInputs = {
  overheads: Overheads;
  /**
   * Percent of stock expected to be lost — damp, damaged, unsold at the end.
   * Fewer units to recover the same money from, so the landing cost rises.
   */
  wastagePercent: number;
  /** Markup applied when a product has no override of its own. */
  defaultProfitPercent: number;
  /** Rupees to round the suggested price to. Zero leaves it exact. */
  rounding: number;
};

export type CostedProductInput = {
  id: string;
  /** Paise paid for the whole lot. */
  purchaseCost: number;
  /** Paise of freight for that lot. Differs per product; the rest do not. */
  transportCost: number;
  /** Saleable units in the lot — the thing `sellingPrice` is the price of. */
  units: number;
  /** Markup override. Null falls back to the sheet default. */
  profitPercent?: number | null;
  /** Paise. What the catalogue charges today, for comparison. */
  sellingPrice: number;
};

export type CostingRow = {
  id: string;
  /**
   * False when the lot has no units or no money in it. Such a product has no
   * landing cost to speak of, so it is shown as incomplete rather than as zero
   * — and it is left out of the overhead split, because overheads have to be
   * recovered from stock that can actually be sold.
   */
  costed: boolean;
  /** Paise, whole lot. */
  directCost: number;
  /** Paise, whole lot. This product's share of the shared overheads. */
  overheadShare: number;
  /** Paise, whole lot. */
  totalLanded: number;
  /** Units left after wastage. Fractional: it is a divisor, not a count. */
  effectiveUnits: number;
  /** Paise. The break-even price — never sell below this. */
  landingPerUnit: number;
  profitPercent: number;
  /** Paise. Landing cost plus markup, rounded. */
  suggestedPrice: number;
  /** Profit as a share of the selling price, which is not the markup. */
  marginPercent: number;
  /** Paise. The live catalogue price. */
  currentPrice: number;
  /** Paise. Positive when the shop charges more than suggested. */
  variance: number;
  /** The live price is below the break-even price: this product loses money. */
  belowCost: boolean;
};

export type CostingSummary = {
  /** Paise. Money tied up in stock, freight included. */
  totalDirectCost: number;
  /** Paise. */
  totalOverheads: number;
  /** Overheads as a percentage of stock value — the rate added to everything. */
  overheadRatePercent: number;
  costedCount: number;
  incompleteCount: number;
  belowCostCount: number;
  /** Paise. Every unit sold at the suggested price. */
  projectedRevenue: number;
  /** Paise. That revenue less what the stock landed at. */
  projectedProfit: number;
};

export function sumOverheads(overheads: Overheads): number {
  return (
    overheads.shopLicence + overheads.employeeSalary + overheads.rent + overheads.miscellaneous
  );
}

/**
 * Splits an integer total across weighted parts so the parts sum to exactly the
 * total — the largest-remainder method.
 *
 * Allocating by ratio alone leaves the column a paisa or two short of the
 * overheads it is supposed to account for, which reads as a bug in a sheet
 * whose whole purpose is to account for money. Flooring each share and handing
 * the leftover paise to the largest fractions spends the total precisely.
 *
 * The ratio is taken before multiplying by the total. Doing it the other way
 * round multiplies two paise figures together, which passes `Number.MAX_SAFE_INTEGER`
 * once a shop has a few lakh in both.
 */
export function allocate(total: number, weights: number[]): number[] {
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0 || weightSum <= 0) return weights.map(() => 0);

  const exact = weights.map((weight) => (weight / weightSum) * total);
  const shares = exact.map((value) => Math.floor(value));

  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);

  let leftover = total - shares.reduce((sum, share) => sum + share, 0);

  for (const { index } of order) {
    if (leftover <= 0) break;
    shares[index] = (shares[index] ?? 0) + 1;
    leftover -= 1;
  }

  return shares;
}

/** Rounds paise to the nearest whole number of rupees the shop prices in. */
function roundToStep(paise: number, stepRupees: number): number {
  if (stepRupees <= 0) return paise;
  const step = stepRupees * 100;
  return Math.round(paise / step) * step;
}

/** A product counts once it has units to sell and money spent on it. */
function isCosted(product: CostedProductInput): boolean {
  return product.units > 0 && product.purchaseCost + product.transportCost > 0;
}

export function computeCosting(
  products: CostedProductInput[],
  inputs: CostingInputs
): { rows: CostingRow[]; summary: CostingSummary } {
  const overheadTotal = sumOverheads(inputs.overheads);
  const wastage = Math.min(Math.max(inputs.wastagePercent, 0), 99);
  const rounding = Math.max(inputs.rounding, 0);

  const directCosts = products.map((product) => product.purchaseCost + product.transportCost);

  // Only stock that can be sold carries overheads, so an incomplete row is
  // weighted zero and its share falls to the products that can recover it.
  const weights = products.map((product, index) =>
    isCosted(product) ? (directCosts[index] ?? 0) : 0
  );

  const shares = allocate(overheadTotal, weights);

  const rows = products.map((product, index) => {
    const directCost = directCosts[index] ?? 0;
    const costed = isCosted(product);
    const overheadShare = shares[index] ?? 0;
    const totalLanded = directCost + overheadShare;
    const effectiveUnits = costed ? product.units * (1 - wastage / 100) : 0;

    const landingPerUnit =
      costed && effectiveUnits > 0 ? Math.round(totalLanded / effectiveUnits) : 0;

    const profitPercent = Math.max(product.profitPercent ?? inputs.defaultProfitPercent, 0);

    let suggestedPrice = costed
      ? roundToStep(Math.round(landingPerUnit * (1 + profitPercent / 100)), rounding)
      : 0;

    // Rounding must never take the price under water. At a sane markup it
    // cannot, but a shop experimenting with 0% and a ₹10 step would find it can.
    if (costed && suggestedPrice < landingPerUnit) {
      suggestedPrice =
        rounding > 0
          ? Math.ceil(landingPerUnit / (rounding * 100)) * (rounding * 100)
          : landingPerUnit;
    }

    const marginPercent =
      suggestedPrice > 0 ? ((suggestedPrice - landingPerUnit) / suggestedPrice) * 100 : 0;

    return {
      id: product.id,
      costed,
      directCost,
      overheadShare,
      totalLanded,
      effectiveUnits,
      landingPerUnit,
      profitPercent,
      suggestedPrice,
      marginPercent,
      currentPrice: product.sellingPrice,
      variance: costed ? product.sellingPrice - suggestedPrice : 0,
      belowCost: costed && product.sellingPrice < landingPerUnit,
    };
  });

  const totalDirectCost = weights.reduce((sum, weight) => sum + weight, 0);

  const projectedRevenue = rows.reduce(
    (sum, row) => sum + Math.round(row.suggestedPrice * row.effectiveUnits),
    0
  );

  const projectedProfit = rows.reduce(
    (sum, row) => sum + Math.round((row.suggestedPrice - row.landingPerUnit) * row.effectiveUnits),
    0
  );

  return {
    rows,
    summary: {
      totalDirectCost,
      totalOverheads: overheadTotal,
      overheadRatePercent: totalDirectCost > 0 ? (overheadTotal / totalDirectCost) * 100 : 0,
      costedCount: rows.filter((row) => row.costed).length,
      incompleteCount: rows.filter((row) => !row.costed).length,
      belowCostCount: rows.filter((row) => row.belowCost).length,
      projectedRevenue,
      projectedProfit,
    },
  };
}
