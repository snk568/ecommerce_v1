/**
 * Money handling.
 *
 * Every amount in this codebase is an integer number of paise. Rupees only
 * ever appear at the edges: admin input and rendered output. Storing rupees as
 * a float would accumulate rounding errors across a cart of thirty items.
 */

/** A product's price fields as they come out of the database. */
export type PriceInput = {
  sellingPrice: number;
  factoryPrice?: number | null;
  discountPercent?: number | null;
};

/**
 * How a price should be rendered.
 *
 * Factory price is optional per product, so there are exactly two shapes. Every
 * surface that shows a price — card, detail page, price-list row, cart line,
 * WhatsApp message, email — branches on this one discriminated union, which is
 * what stops them drifting apart as the site grows.
 */
export type PriceDisplay =
  | { kind: 'plain'; selling: number }
  | {
      kind: 'discounted';
      selling: number;
      factory: number;
      discountPercent: number;
      savings: number;
    };

export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function fromPaise(paise: number): number {
  return paise / 100;
}

/**
 * Formats paise as Indian rupees. Whole amounts drop the decimals, because a
 * cracker price list reads `₹250`, never `₹250.00`.
 */
export function formatINR(paise: number): string {
  const hasFraction = paise % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(fromPaise(paise));
}

/** Percentage off, rounded to a whole number the way price lists quote it. */
export function deriveDiscountPercent(factoryPaise: number, sellingPaise: number): number {
  if (factoryPaise <= 0 || sellingPaise >= factoryPaise) return 0;
  return Math.round(((factoryPaise - sellingPaise) / factoryPaise) * 100);
}

/** Applies a percentage discount to a factory price, returning paise. */
export function applyDiscount(factoryPaise: number, percent: number): number {
  const clamped = Math.min(Math.max(percent, 0), 100);
  return Math.round(factoryPaise * (1 - clamped / 100));
}

/**
 * Resolves what to show for a product.
 *
 * A factory price only counts when it is genuinely above the selling price. An
 * equal or lower one would render as "0% OFF" with a struck-through number
 * identical to the price beside it, which looks broken rather than cheap — so
 * it degrades to a plain price instead.
 */
export function getPriceDisplay(product: PriceInput): PriceDisplay {
  const { sellingPrice, factoryPrice, discountPercent } = product;

  if (typeof factoryPrice !== 'number' || factoryPrice <= sellingPrice) {
    return { kind: 'plain', selling: sellingPrice };
  }

  const percent =
    typeof discountPercent === 'number' && discountPercent > 0
      ? Math.round(discountPercent)
      : deriveDiscountPercent(factoryPrice, sellingPrice);

  return {
    kind: 'discounted',
    selling: sellingPrice,
    factory: factoryPrice,
    discountPercent: percent,
    savings: factoryPrice - sellingPrice,
  };
}

/** Cart and order arithmetic, in paise throughout. */
export function sumLines(lines: Array<{ sellingPrice: number; quantity: number }>): number {
  return lines.reduce((total, line) => total + line.sellingPrice * line.quantity, 0);
}

export function sumSavings(
  lines: Array<{ sellingPrice: number; factoryPrice?: number | null; quantity: number }>
): number {
  return lines.reduce((total, line) => {
    const display = getPriceDisplay(line);
    return display.kind === 'discounted' ? total + display.savings * line.quantity : total;
  }, 0);
}
