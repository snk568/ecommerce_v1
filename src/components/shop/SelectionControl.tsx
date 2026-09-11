'use client';

import { Check, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { useCart } from '@/store/cart';

import { QuantityStepper } from './QuantityStepper';

import type { CatalogProduct } from '@/types/catalog';

type SelectionControlProps = {
  product: CatalogProduct;
  size?: 'sm' | 'md';
  layout?: keyof typeof LAYOUTS;
  className?: string;
};

/**
 * The row, the stepper and the action must switch from stacked to side by side
 * at the same width, so all three class sets live here together.
 *
 * This previously took the row's classes as an opaque string, which meant the
 * stepper could not be given the matching reset — it stayed `w-full` in row
 * mode and pushed the button clean off the edge of the card.
 */
const LAYOUTS = {
  /**
   * The same card renders 2-up on a phone and 4-up on a desktop, so it switches
   * on its own width with a container query rather than the viewport's.
   *
   * 230px because a 3-up tablet card is around 195px of content: at a lower
   * threshold it would form a row with barely 75px left for the button, which
   * clips exactly as before, just at a different width.
   */
  card: {
    row: '@min-[230px]:flex-row @min-[230px]:items-center',
    stepper: 'w-full @min-[230px]:w-auto @min-[230px]:shrink-0',
    action: 'w-full @min-[230px]:flex-1',
  },
  /** Detail page and quick view always have a full column to work with. */
  wide: {
    row: 'sm:flex-row sm:items-center',
    stepper: 'w-full sm:w-auto sm:shrink-0',
    action: 'w-full sm:w-auto sm:min-w-44',
  },
  /** The sticky mobile bar has one line and no option to stack. */
  bar: {
    row: 'flex-row items-center',
    stepper: 'w-auto shrink-0',
    action: 'min-w-0 flex-1',
  },
} as const;

/**
 * Quantity plus add, shared by the card, the quick view and the product page.
 *
 * Two modes, and the distinction is the whole point:
 *
 * - **Not chosen yet** — the stepper holds a local "how many to add" value and
 *   the button commits it.
 * - **Already chosen** — the stepper is bound straight to the selection, so
 *   changing it updates the drawer, the total and the submitted enquiry
 *   immediately. There is nothing to commit, so the button becomes a status.
 *
 * The stepper is also the only count shown: it is the live one, so a separate
 * badge would just repeat it.
 */
export function SelectionControl({
  product,
  size = 'sm',
  layout = 'card',
  className,
}: SelectionControlProps) {
  const t = useTranslations('cart');
  const tp = useTranslations('product');

  const add = useCart((state) => state.add);
  const setQuantity = useCart((state) => state.setQuantity);
  const lines = useCart((state) => state.lines);
  const hydrated = useCart((state) => state.hydrated);

  const [pending, setPending] = useState(1);

  const styles = LAYOUTS[layout];
  const inCart = hydrated ? lines.find((line) => line.productId === product.id) : undefined;

  if (!product.inStock) {
    return (
      <Button block disabled size={size} variant="outline">
        {tp('outOfStock')}
      </Button>
    );
  }

  return (
    <div className={cn('flex flex-col gap-2', styles.row, className)}>
      <QuantityStepper
        className={styles.stepper}
        decreaseLabel={t('decrease')}
        increaseLabel={t('increase')}
        // Zero removes the item, so a customer can undo a choice with the same
        // control that made it.
        min={inCart ? 0 : 1}
        onChange={inCart ? (next) => setQuantity(product.id, next) : setPending}
        quantityLabel={t('quantityFor', { name: product.name.en })}
        size={size}
        value={inCart ? inCart.quantity : pending}
      />

      {inCart ? (
        <span
          className={cn(
            'inline-flex min-w-0 items-center justify-center gap-1.5 rounded-full',
            'bg-green-subtle font-semibold text-green',
            size === 'sm' ? 'h-9 px-4 text-sm' : 'h-11 px-5 text-[0.9375rem]',
            styles.action
          )}
          role="status"
        >
          <Check aria-hidden="true" className="size-4 shrink-0" />
          <span className="truncate">{t('added')}</span>
        </span>
      ) : (
        <Button
          className={cn('min-w-0', styles.action)}
          onClick={() => {
            add(product, pending);
            setPending(1);
          }}
          size={size}
          variant="saffron"
        >
          <Plus aria-hidden="true" className="size-4 shrink-0" />
          <span className="truncate">{t('add')}</span>
        </Button>
      )}
    </div>
  );
}
