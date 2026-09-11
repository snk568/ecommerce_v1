'use client';

import { useTranslations } from 'next-intl';

import { formatINR, getPriceDisplay } from '@/lib/money';

import { SelectionControl } from './SelectionControl';

import type { CatalogProduct } from '@/types/catalog';

/**
 * Keeps the price and the add control reachable on a phone.
 *
 * The gallery alone fills a phone screen, so on the product page the real
 * action sits below the fold from the moment the page opens. Desktop has it in
 * view already, which is why this is hidden from `lg` up.
 */
export function StickyBuyBar({ product }: { product: CatalogProduct }) {
  const t = useTranslations('product');
  const price = getPriceDisplay(product);

  if (!product.inStock) return null;

  return (
    <div className="sticky bottom-0 z-30 -mx-4 mt-8 border-t border-border bg-paper/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:-mx-6 sm:px-6 lg:hidden">
      <div className="flex items-center gap-3">
        <div className="min-w-0 shrink-0">
          <p className="font-sans text-lg font-extrabold tracking-tight text-maroon">
            {formatINR(price.selling)}
          </p>
          {price.kind === 'discounted' ? (
            <p className="text-xs text-ink-subtle line-through">
              <span className="sr-only">{t('factoryPrice')} </span>
              {formatINR(price.factory)}
            </p>
          ) : null}
        </div>

        <SelectionControl className="min-w-0 flex-1" layout="bar" product={product} />
      </div>
    </div>
  );
}
