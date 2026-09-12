'use client';

import { Phone, ShoppingBag } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';

import { Logo } from '@/components/brand/Logo';
import { Link } from '@/i18n/navigation';
import { pickLocalized } from '@/lib/localized';
import { cn } from '@/lib/utils';
import { useCart, useCartTotals } from '@/store/cart';

import { LocaleSwitch } from './LocaleSwitch';
import { ThemeToggle } from './ThemeToggle';

import type { ShopSettings } from '@/types/catalog';

// Radix's dialog and the whole enquiry form stay out of the first load; they
// arrive the moment someone opens their selection.
const CartDrawer = dynamic(() => import('@/components/shop/CartDrawer').then((m) => m.CartDrawer));

export function Header({ settings }: { settings: ShopSettings }) {
  const locale = useLocale();
  const t = useTranslations('nav');

  const cartOpen = useCart((state) => state.drawerOpen);
  const setCartOpen = useCart((state) => state.setDrawerOpen);
  const hydrated = useCart((state) => state.hydrated);
  const { lineCount } = useCartTotals();

  const shopName = pickLocalized(settings.shopName, locale);
  const tagline = pickLocalized(settings.tagline, locale);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-paper/90 backdrop-blur-md">
        <div className="container-page flex h-16 items-center gap-3 sm:h-20">
          <Link
            aria-label={shopName}
            className="mr-auto min-w-0 rounded-lg focus-visible:outline-offset-4"
            href="/"
          >
            <Logo shopName={shopName} tagline={tagline} />
          </Link>

          {settings.phone ? (
            <a
              className="hidden items-center gap-2 rounded-full bg-surface px-4 py-2.5 text-sm font-semibold shadow-card transition-colors hover:text-maroon lg:inline-flex"
              href={`tel:${settings.phone}`}
            >
              <Phone aria-hidden="true" className="size-4 text-maroon" />
              {settings.phone}
            </a>
          ) : null}

          <div className="hidden items-center gap-2 sm:flex">
            <LocaleSwitch />
            <ThemeToggle />
          </div>

          <button
            className={cn(
              'inline-flex h-11 items-center gap-2 rounded-full bg-saffron px-4 font-semibold text-saffron-foreground',
              'shadow-card transition-all hover:bg-saffron-hover hover:shadow-card-hover active:scale-[0.97]',
              'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus-ring'
            )}
            onClick={() => setCartOpen(true)}
            type="button"
          >
            <ShoppingBag aria-hidden="true" className="size-4.5" />
            <span className="hidden sm:inline">{t('viewSelection')}</span>
            {hydrated && lineCount > 0 ? (
              <span
                className="grid min-w-6 place-items-center rounded-full bg-saffron-foreground px-1.5 text-xs font-bold text-saffron animate-[pop_240ms_cubic-bezier(0.34,1.56,0.64,1)]"
                key={lineCount}
              >
                {lineCount}
              </span>
            ) : null}
          </button>
        </div>

        {/* The controls that do not fit beside the logo on a phone get their own
            slim row rather than being hidden behind a hamburger — there are only
            three of them and they are all one tap. */}
        <div className="container-page flex items-center justify-between gap-3 border-t border-border py-2 sm:hidden">
          <LocaleSwitch />
          <div className="flex items-center gap-1">
            {settings.phone ? (
              <a
                aria-label={settings.phone}
                className="grid size-10 place-items-center rounded-full text-maroon transition-colors hover:bg-surface-sunken"
                href={`tel:${settings.phone}`}
              >
                <Phone aria-hidden="true" className="size-4.5" />
              </a>
            ) : null}
            <ThemeToggle />
          </div>
        </div>
      </header>

      {cartOpen ? (
        <CartDrawer
          minOrderValue={settings.minOrderValue}
          onOpenChange={setCartOpen}
          open={cartOpen}
        />
      ) : null}
    </>
  );
}
