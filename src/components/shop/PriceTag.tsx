import { formatINR, getPriceDisplay } from '@/lib/money';
import { cn } from '@/lib/utils';

import type { PriceInput } from '@/lib/money';

type PriceTagProps = {
  price: PriceInput;
  unit?: string;
  factoryLabel: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

const SIZES = {
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-3xl',
} as const;

/**
 * The single place a price is rendered.
 *
 * Factory price is optional per product, so this branches on the discriminated
 * union from `getPriceDisplay`. With no factory price there is no struck-through
 * ghost and no badge — just the price, rather than a "0% OFF" that reads as
 * broken.
 *
 * On a card the unit sits on its own line. Shop units are written by the owner
 * and run long ("1 packet (10 pieces)"), which inline would push the struck
 * price onto a third ragged line in a 130px-wide column.
 */
export function PriceTag({ price, unit, factoryLabel, size = 'md', className }: PriceTagProps) {
  const display = getPriceDisplay(price);
  const stackUnit = size === 'sm';

  const amount = (
    <>
      <span className={cn('font-sans font-extrabold tracking-tight text-maroon', SIZES[size])}>
        {formatINR(display.selling)}
      </span>

      {display.kind === 'discounted' ? (
        <span className="text-sm text-ink-subtle line-through">
          <span className="sr-only">{factoryLabel} </span>
          {formatINR(display.factory)}
        </span>
      ) : null}
    </>
  );

  if (stackUnit) {
    return (
      <div className={cn('min-w-0', className)}>
        <p className="flex flex-wrap items-baseline gap-x-2">{amount}</p>
        {unit ? <p className="line-clamp-1 text-xs text-ink-subtle">/ {unit}</p> : null}
      </div>
    );
  }

  return (
    <p className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-0.5', className)}>
      {amount}
      {unit ? <span className="text-sm text-ink-subtle">/ {unit}</span> : null}
    </p>
  );
}
