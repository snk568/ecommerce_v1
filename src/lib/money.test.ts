import { describe, expect, it } from 'vitest';

import {
  applyDiscount,
  deriveDiscountPercent,
  formatINR,
  fromPaise,
  getPriceDisplay,
  sumLines,
  sumSavings,
  toPaise,
} from './money';

describe('paise conversion', () => {
  it('round-trips whole rupees', () => {
    expect(toPaise(250)).toBe(25_000);
    expect(fromPaise(25_000)).toBe(250);
  });

  it('rounds rather than truncating fractional paise', () => {
    expect(toPaise(99.995)).toBe(10_000);
    expect(toPaise(12.345)).toBe(1235);
  });

  it('keeps a long cart exact, which floating-point rupees would not', () => {
    const lines = Array.from({ length: 30 }, () => ({ sellingPrice: toPaise(0.1), quantity: 1 }));
    expect(sumLines(lines)).toBe(300);
    expect(fromPaise(sumLines(lines))).toBe(3);
  });
});

describe('formatINR', () => {
  it('drops decimals on whole amounts', () => {
    expect(formatINR(25_000)).toBe('₹250');
  });

  it('keeps decimals when there are paise', () => {
    expect(formatINR(25_050)).toBe('₹250.50');
  });

  it('uses the Indian digit grouping', () => {
    expect(formatINR(1_00_00_000)).toBe('₹1,00,000');
  });
});

describe('deriveDiscountPercent', () => {
  it('computes a whole-number percentage', () => {
    expect(deriveDiscountPercent(50_000, 10_000)).toBe(80);
  });

  it('returns zero when the selling price is not below the factory price', () => {
    expect(deriveDiscountPercent(10_000, 10_000)).toBe(0);
    expect(deriveDiscountPercent(10_000, 12_000)).toBe(0);
  });

  it('returns zero for a missing factory price rather than dividing by zero', () => {
    expect(deriveDiscountPercent(0, 5_000)).toBe(0);
  });
});

describe('applyDiscount', () => {
  it('applies a percentage', () => {
    expect(applyDiscount(50_000, 80)).toBe(10_000);
  });

  it('clamps out-of-range percentages', () => {
    expect(applyDiscount(50_000, 150)).toBe(0);
    expect(applyDiscount(50_000, -10)).toBe(50_000);
  });
});

describe('getPriceDisplay', () => {
  it('is plain when there is no factory price', () => {
    expect(getPriceDisplay({ sellingPrice: 10_000 })).toEqual({
      kind: 'plain',
      selling: 10_000,
    });
  });

  it('is plain when the factory price is explicitly null', () => {
    expect(getPriceDisplay({ sellingPrice: 10_000, factoryPrice: null }).kind).toBe('plain');
  });

  it('degrades to plain rather than showing a 0% badge when prices are equal', () => {
    expect(getPriceDisplay({ sellingPrice: 10_000, factoryPrice: 10_000 }).kind).toBe('plain');
  });

  it('degrades to plain when the factory price is somehow lower', () => {
    expect(getPriceDisplay({ sellingPrice: 10_000, factoryPrice: 8_000 }).kind).toBe('plain');
  });

  it('derives the discount when none is stored', () => {
    expect(getPriceDisplay({ sellingPrice: 10_000, factoryPrice: 50_000 })).toEqual({
      kind: 'discounted',
      selling: 10_000,
      factory: 50_000,
      discountPercent: 80,
      savings: 40_000,
    });
  });

  it('prefers a stored discount over the derived one', () => {
    const display = getPriceDisplay({
      sellingPrice: 10_000,
      factoryPrice: 50_000,
      discountPercent: 75,
    });

    expect(display.kind === 'discounted' && display.discountPercent).toBe(75);
  });

  it('ignores a zero stored discount and derives instead', () => {
    const display = getPriceDisplay({
      sellingPrice: 10_000,
      factoryPrice: 50_000,
      discountPercent: 0,
    });

    expect(display.kind === 'discounted' && display.discountPercent).toBe(80);
  });
});

describe('cart totals', () => {
  const lines = [
    { sellingPrice: 10_000, factoryPrice: 50_000, quantity: 2 },
    { sellingPrice: 5_000, factoryPrice: null, quantity: 3 },
  ];

  it('sums line totals', () => {
    expect(sumLines(lines)).toBe(35_000);
  });

  it('counts savings only on discounted lines', () => {
    expect(sumSavings(lines)).toBe(80_000);
  });

  it('reports no savings when nothing is discounted', () => {
    expect(sumSavings([{ sellingPrice: 5_000, quantity: 4 }])).toBe(0);
  });
});
