import { describe, expect, it } from 'vitest';

import { allocate, computeCosting, sumOverheads } from './costing';
import { toPaise } from './money';

import type { CostedProductInput, CostingInputs } from './costing';

const NO_OVERHEADS = { shopLicence: 0, employeeSalary: 0, rent: 0, miscellaneous: 0 };

function inputs(overrides: Partial<CostingInputs> = {}): CostingInputs {
  return {
    overheads: NO_OVERHEADS,
    wastagePercent: 0,
    defaultProfitPercent: 0,
    rounding: 0,
    ...overrides,
  };
}

function product(overrides: Partial<CostedProductInput> = {}): CostedProductInput {
  return {
    id: 'p1',
    purchaseCost: toPaise(10_000),
    transportCost: toPaise(2000),
    units: 100,
    sellingPrice: toPaise(200),
    ...overrides,
  };
}

describe('allocate', () => {
  it('splits in proportion to the weights', () => {
    expect(allocate(1000, [1, 1])).toEqual([500, 500]);
    expect(allocate(1000, [3, 1])).toEqual([750, 250]);
  });

  it('spends the total exactly when the split does not divide evenly', () => {
    const shares = allocate(1000, [1, 1, 1]);
    expect(shares.reduce((sum, share) => sum + share, 0)).toBe(1000);
    expect(shares).toEqual([334, 333, 333]);
  });

  it('gives a zero-weight part nothing', () => {
    expect(allocate(900, [1, 0, 2])).toEqual([300, 0, 600]);
  });

  it('returns zeroes rather than dividing by zero when nothing has weight', () => {
    expect(allocate(500, [0, 0])).toEqual([0, 0]);
    expect(allocate(0, [1, 2])).toEqual([0, 0]);
  });

  it('stays exact at paise scale on the numbers a real shop has', () => {
    const weights = [523_71, 1_04_233, 9_87_12, 45_003, 7_77_777];
    const total = toPaise(50_000);
    const shares = allocate(total, weights);
    expect(shares.reduce((sum, share) => sum + share, 0)).toBe(total);
  });
});

describe('landing cost', () => {
  it('is purchase plus transport over units when there are no overheads', () => {
    const { rows } = computeCosting([product()], inputs());
    expect(rows[0]?.landingPerUnit).toBe(toPaise(120));
  });

  it('adds the overhead share in proportion to stock value', () => {
    // ₹50,000 of overheads against ₹5,00,000 of stock is a flat 10%.
    const products = [
      product({ id: 'cheap', purchaseCost: toPaise(50_000), transportCost: 0, units: 100 }),
      product({ id: 'dear', purchaseCost: toPaise(4_50_000), transportCost: 0, units: 100 }),
    ];

    const { rows, summary } = computeCosting(
      products,
      inputs({ overheads: { ...NO_OVERHEADS, rent: toPaise(50_000) } })
    );

    expect(summary.overheadRatePercent).toBeCloseTo(10);
    // Each product carries 10% of its own value, not an equal slice.
    expect(rows[0]?.overheadShare).toBe(toPaise(5000));
    expect(rows[1]?.overheadShare).toBe(toPaise(45_000));
    expect(rows[0]?.landingPerUnit).toBe(toPaise(550));
    expect(rows[1]?.landingPerUnit).toBe(toPaise(4950));
  });

  it('never lets the allocated shares drift from the overhead total', () => {
    const products = Array.from({ length: 7 }, (_, index) =>
      product({ id: `p${index}`, purchaseCost: toPaise(1000 + index), transportCost: 0 })
    );

    const overheads = { ...NO_OVERHEADS, rent: toPaise(1000) };
    const { rows } = computeCosting(products, inputs({ overheads }));

    const allocated = rows.reduce((sum, row) => sum + row.overheadShare, 0);
    expect(allocated).toBe(sumOverheads(overheads));
  });

  it('raises the per-unit cost when stock is expected to be lost', () => {
    const { rows } = computeCosting([product()], inputs({ wastagePercent: 20 }));
    // ₹12,000 recovered from 80 sellable units rather than 100.
    expect(rows[0]?.effectiveUnits).toBe(80);
    expect(rows[0]?.landingPerUnit).toBe(toPaise(150));
  });
});

describe('incomplete rows', () => {
  it('marks a product with no units as not costed instead of dividing by zero', () => {
    const { rows, summary } = computeCosting([product({ units: 0 })], inputs());

    expect(rows[0]?.costed).toBe(false);
    expect(rows[0]?.landingPerUnit).toBe(0);
    expect(Number.isFinite(rows[0]?.landingPerUnit)).toBe(true);
    expect(summary.incompleteCount).toBe(1);
  });

  it('marks a product with no money spent on it as not costed', () => {
    const { rows } = computeCosting([product({ purchaseCost: 0, transportCost: 0 })], inputs());
    expect(rows[0]?.costed).toBe(false);
  });

  it('leaves incomplete rows out of the overhead split', () => {
    const products = [product({ id: 'real' }), product({ id: 'empty', units: 0 })];
    const overheads = { ...NO_OVERHEADS, rent: toPaise(1000) };

    const { rows } = computeCosting(products, inputs({ overheads }));

    expect(rows[1]?.overheadShare).toBe(0);
    // The sellable product carries all of it, because it is what must recover it.
    expect(rows[0]?.overheadShare).toBe(toPaise(1000));
  });
});

describe('suggested price', () => {
  it('treats the profit percent as a markup on landing cost', () => {
    const { rows } = computeCosting([product()], inputs({ defaultProfitPercent: 40 }));
    expect(rows[0]?.suggestedPrice).toBe(toPaise(168));
  });

  it('reports the margin, which is not the markup', () => {
    const { rows } = computeCosting([product()], inputs({ defaultProfitPercent: 40 }));
    // 40% on cost is 28.57% of the selling price — the number that is actually earned.
    expect(rows[0]?.marginPercent).toBeCloseTo(28.571, 2);
  });

  it('lets a product override the sheet default', () => {
    const { rows } = computeCosting(
      [product({ profitPercent: 100 })],
      inputs({ defaultProfitPercent: 40 })
    );
    expect(rows[0]?.suggestedPrice).toBe(toPaise(240));
  });

  it('rounds to the step the shop prices in', () => {
    const { rows } = computeCosting(
      [product({ purchaseCost: toPaise(10_123), transportCost: 0, units: 100 })],
      inputs({ defaultProfitPercent: 40, rounding: 5 })
    );
    // ₹101.23 landed, ₹141.72 with markup, priced at ₹140.
    expect(rows[0]?.suggestedPrice).toBe(toPaise(140));
  });

  it('never rounds a price below the landing cost', () => {
    const { rows } = computeCosting(
      [product({ purchaseCost: toPaise(10_100), transportCost: 0, units: 100 })],
      inputs({ defaultProfitPercent: 0, rounding: 10 })
    );
    // ₹101 landed would round down to ₹100 and sell at a loss.
    expect(rows[0]?.suggestedPrice).toBe(toPaise(110));
    expect(rows[0]?.suggestedPrice).toBeGreaterThanOrEqual(rows[0]?.landingPerUnit ?? 0);
  });
});

describe('comparison with the live catalogue', () => {
  it('flags a product selling below its landing cost', () => {
    const { rows, summary } = computeCosting([product({ sellingPrice: toPaise(100) })], inputs());

    expect(rows[0]?.belowCost).toBe(true);
    expect(summary.belowCostCount).toBe(1);
  });

  it('does not flag a product priced above landing cost', () => {
    const { rows } = computeCosting([product({ sellingPrice: toPaise(130) })], inputs());
    expect(rows[0]?.belowCost).toBe(false);
  });

  it('reports how far the live price sits from the suggestion', () => {
    const { rows } = computeCosting(
      [product({ sellingPrice: toPaise(200) })],
      inputs({ defaultProfitPercent: 40 })
    );
    // Charging ₹200 against a ₹168 suggestion.
    expect(rows[0]?.variance).toBe(toPaise(32));
  });
});

describe('summary', () => {
  it('projects revenue and profit across every sellable unit', () => {
    const { summary } = computeCosting([product()], inputs({ defaultProfitPercent: 50 }));

    // 100 units at ₹180 against ₹120 landed.
    expect(summary.projectedRevenue).toBe(toPaise(18_000));
    expect(summary.projectedProfit).toBe(toPaise(6000));
  });

  it('reports a zero overhead rate rather than a division by zero with no stock', () => {
    const { summary } = computeCosting([], inputs({ overheads: { ...NO_OVERHEADS, rent: 100 } }));
    expect(summary.overheadRatePercent).toBe(0);
    expect(summary.totalDirectCost).toBe(0);
  });
});
