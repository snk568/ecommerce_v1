'use client';

import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';

import type { ProductSort } from '@/lib/queries';

type CatalogToolbarProps = {
  search: string;
  onSearchChange: (value: string) => void;
  inStockOnly: boolean;
  onInStockChange: (value: boolean) => void;
  sort: ProductSort;
  onSortChange: (value: ProductSort) => void;
};

export function CatalogToolbar({
  search,
  onSearchChange,
  inStockOnly,
  onInStockChange,
  sort,
  onSortChange,
}: CatalogToolbarProps) {
  const t = useTranslations('catalogue');

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-surface p-3 shadow-card sm:flex-row sm:items-center">
      <div className="relative min-w-0 flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
        />
        <input
          aria-label={t('searchLabel')}
          className={cn(
            'h-12 w-full rounded-xl bg-surface-warm pl-11 pr-10 text-[0.9375rem]',
            'placeholder:text-ink-subtle',
            'focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-focus-ring'
          )}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={t('searchPlaceholder')}
          type="search"
          value={search}
        />
        {search ? (
          <button
            aria-label={t('clearSearch')}
            className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-subtle transition-colors hover:bg-surface-sunken hover:text-ink"
            onClick={() => onSearchChange('')}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <label
          className={cn(
            'inline-flex h-12 shrink-0 cursor-pointer items-center gap-2.5 rounded-xl px-4 text-sm font-semibold transition-colors',
            inStockOnly ? 'bg-green-subtle text-green' : 'bg-surface-warm text-ink-muted'
          )}
        >
          <input
            checked={inStockOnly}
            className="size-4 accent-[var(--green)]"
            onChange={(event) => onInStockChange(event.target.checked)}
            type="checkbox"
          />
          <span className="whitespace-nowrap">{t('inStockOnly')}</span>
        </label>

        <div className="relative min-w-0 flex-1 sm:flex-none">
          <SlidersHorizontal
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
          />
          <select
            aria-label={t('sortBy')}
            className={cn(
              'h-12 w-full cursor-pointer appearance-none rounded-xl bg-surface-warm pl-10 pr-9 text-sm font-semibold text-ink',
              'focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-focus-ring'
            )}
            onChange={(event) => onSortChange(event.target.value as ProductSort)}
            value={sort}
          >
            <option value="featured">{t('sortFeatured')}</option>
            <option value="price-asc">{t('sortPriceAsc')}</option>
            <option value="price-desc">{t('sortPriceDesc')}</option>
            <option value="name">{t('sortName')}</option>
          </select>
        </div>
      </div>
    </div>
  );
}
