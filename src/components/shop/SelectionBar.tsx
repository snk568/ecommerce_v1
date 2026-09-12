'use client';

import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { usePathname } from '@/i18n/navigation';
import { formatINR } from '@/lib/money';
import { cn } from '@/lib/utils';
import { useCart, useCartTotals } from '@/store/cart';

/**
 * A persistent way to reach the selection once something is in it.
 *
 * The header holds the only other route to the drawer, and on a phone it
 * collapses to an icon with a small badge — easy to miss after scrolling
 * through a long catalogue. This follows the page instead: full width at the
 * bottom on a phone, where the thumb already is, and a floating pill on
 * desktop so it does not sit across the content.
 *
 * Hidden when the selection is empty, so it never takes space it has not
 * earned.
 */
export function SelectionBar() {
  const t = useTranslations('cart');
  const pathname = usePathname();

  const hydrated = useCart((state) => state.hydrated);
  const drawerOpen = useCart((state) => state.drawerOpen);
  const setDrawerOpen = useCart((state) => state.setDrawerOpen);
  const { subtotal, lineCount } = useCartTotals();

  // A product page has its own bottom bar for adding; two stacked bars on a
  // phone would leave almost no room for the product itself. That bar carries
  // its own link to the selection instead.
  const onProductPage = pathname.startsWith('/crackers/');

  if (!hydrated || lineCount === 0 || onProductPage) return null;

  return (
    <div
      aria-label={t('titleWithCount', { count: lineCount })}
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-0 z-30',
        'sm:inset-x-auto sm:bottom-6 sm:right-6',
        // Stays out of the way while the drawer it opens is on screen.
        drawerOpen && 'hidden'
      )}
      role="region"
    >
      <div
        className={cn(
          'pointer-events-auto flex items-center gap-3',
          'border-t border-border bg-surface/95 px-4 py-3 backdrop-blur-md shadow-float',
          'pb-[max(0.75rem,env(safe-area-inset-bottom))]',
          'sm:rounded-full sm:border sm:py-2.5 sm:pl-5 sm:pr-2.5',
          'animate-[fade-up_240ms_cubic-bezier(0.16,1,0.3,1)]'
        )}
      >
        <ShoppingBag aria-hidden="true" className="size-5 shrink-0 text-maroon sm:hidden" />

        <div className="min-w-0 flex-1 sm:flex-none">
          <p className="text-xs text-ink-muted">{t('itemCount', { count: lineCount })}</p>
          <p className="font-sans text-lg font-extrabold leading-tight tracking-tight text-maroon tabular-nums">
            {formatINR(subtotal)}
          </p>
        </div>

        <button
          className={cn(
            'inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-saffron px-5',
            'font-semibold text-saffron-foreground shadow-card transition-all',
            'hover:bg-saffron-hover active:scale-[0.97]',
            'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus-ring'
          )}
          onClick={() => setDrawerOpen(true)}
          type="button"
        >
          {t('reviewAndSend')}
          <ArrowRight aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}
