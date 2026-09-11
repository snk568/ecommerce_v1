'use client';

import { PackageOpen, RotateCw, TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ProductCard, ProductCardSkeleton } from '@/components/shop/ProductCard';
import { Button } from '@/components/ui/Button';
import { useDebounced } from '@/hooks/useDebounced';

import { CatalogToolbar } from './CatalogToolbar';
import { CategoryFilter } from './CategoryFilter';

import type { ProductSort } from '@/lib/queries';
import type { CatalogCategory, CatalogProduct } from '@/types/catalog';

// The quick-view dialog is only ever opened deliberately, so its code — and
// Radix's dialog machinery — stays out of the first load.
const QuickView = dynamic(() => import('./QuickView').then((m) => m.QuickView));

export type CatalogFilters = {
  category?: string;
  search: string;
  sort: ProductSort;
  inStockOnly: boolean;
};

type CatalogProps = {
  categories: CatalogCategory[];
  initialProducts: CatalogProduct[];
  initialTotal: number;
  initialHasMore: boolean;
  /** Parsed from the URL on the server, so a shared filtered link renders correctly. */
  initialFilters: CatalogFilters;
  pageSize: number;
};

/** 'replacing' throws the grid away; 'appending' keeps it and adds below. */
type Mode = 'idle' | 'replacing' | 'appending';

export function Catalog({
  categories,
  initialProducts,
  initialTotal,
  initialHasMore,
  initialFilters,
  pageSize,
}: CatalogProps) {
  const t = useTranslations('catalogue');

  const [filters, setFilters] = useState<CatalogFilters>(initialFilters);
  const [products, setProducts] = useState(initialProducts);
  const [total, setTotal] = useState(initialTotal);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [page, setPage] = useState(1);
  const [mode, setMode] = useState<Mode>('idle');
  const [failed, setFailed] = useState(false);
  const [quickView, setQuickView] = useState<CatalogProduct | null>(null);

  const debouncedSearch = useDebounced(filters.search);
  const section = useRef<HTMLElement | null>(null);
  const sentinel = useRef<HTMLDivElement | null>(null);
  // Skips the first run, whose results the server already sent.
  const isFirstRun = useRef(true);
  // Lets a newer request cancel whatever is still in flight.
  const inFlight = useRef<AbortController | null>(null);

  const isFiltered = Boolean(
    filters.category || filters.search.trim() || filters.inStockOnly || filters.sort !== 'featured'
  );

  const buildQuery = useCallback(
    (nextPage: number) => {
      const params = new URLSearchParams();
      if (filters.category) params.set('category', filters.category);
      if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim());
      if (filters.sort !== 'featured') params.set('sort', filters.sort);
      if (filters.inStockOnly) params.set('inStock', '1');
      if (nextPage > 1) params.set('page', String(nextPage));
      return params;
    },
    [filters.category, filters.sort, filters.inStockOnly, debouncedSearch]
  );

  const load = useCallback(
    async (nextPage: number, replace: boolean) => {
      // Typing quickly fires several requests; without this the slowest one
      // could land last and paint results for a query already abandoned.
      inFlight.current?.abort();
      const controller = new AbortController();
      inFlight.current = controller;

      setFailed(false);
      setMode(replace ? 'replacing' : 'appending');

      try {
        const response = await fetch(`/api/products?${buildQuery(nextPage).toString()}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(String(response.status));

        const data = (await response.json()) as {
          products: CatalogProduct[];
          total?: number;
          hasMore: boolean;
        };

        setProducts((current) => (replace ? data.products : [...current, ...data.products]));
        // The total only comes back with the first page; later pages keep it.
        if (typeof data.total === 'number') setTotal(data.total);
        setHasMore(data.hasMore);
        setPage(nextPage);
      } catch (error) {
        // An aborted request was replaced on purpose — not a failure to report.
        if ((error as Error)?.name !== 'AbortError') setFailed(true);
      } finally {
        if (inFlight.current === controller) {
          inFlight.current = null;
          setMode('idle');
        }
      }
    },
    [buildQuery]
  );

  // Refetch from page one whenever a filter changes, and mirror it into the URL
  // so the view is shareable and survives a reload.
  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }

    const query = buildQuery(1).toString();
    window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname);

    void load(1, true);

    // Bring the top of the results back into view, but only when it has been
    // scrolled past — otherwise this jumps the page for no reason.
    const top = section.current?.getBoundingClientRect().top;
    if (typeof top === 'number' && top < 0) {
      section.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [buildQuery, load]);

  // Auto-load as the sentinel comes into view. The button below it stays
  // available for keyboard and screen-reader users, who never scroll it into
  // range by pointer.
  useEffect(() => {
    const node = sentinel.current;
    if (!node || !hasMore || mode !== 'idle' || failed) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void load(page + 1, false);
      },
      { rootMargin: '600px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, mode, failed, page, load]);

  useEffect(() => () => inFlight.current?.abort(), []);

  function update(patch: Partial<CatalogFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
  }

  function clearFilters() {
    setFilters({ category: undefined, search: '', sort: 'featured', inStockOnly: false });
  }

  const skeletons = Array.from({ length: pageSize }, (_, index) => (
    <ProductCardSkeleton key={`skeleton-${index}`} />
  ));

  const showEmpty = mode !== 'replacing' && !failed && products.length === 0;

  return (
    <section aria-labelledby="catalog-heading" className="scroll-mt-24" id="catalog" ref={section}>
      <div className="flex flex-col gap-5">
        {categories.length > 0 ? (
          <CategoryFilter
            activeSlug={filters.category}
            categories={categories}
            onChange={(category) => update({ category })}
          />
        ) : null}

        <CatalogToolbar
          inStockOnly={filters.inStockOnly}
          onInStockChange={(inStockOnly) => update({ inStockOnly })}
          onSearchChange={(search) => update({ search })}
          onSortChange={(sort) => update({ sort })}
          search={filters.search}
          sort={filters.sort}
        />

        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div className="flex items-baseline gap-3">
            {/* Announced, because filtering swaps the grid without a navigation
                and there is otherwise nothing to tell a screen reader. */}
            <h2
              aria-live="polite"
              className="font-sans text-sm font-semibold text-ink-muted"
              id="catalog-heading"
            >
              {mode === 'replacing' ? t('loading') : t('resultCount', { count: total })}
            </h2>
            {isFiltered ? (
              <button
                className="text-sm font-semibold text-maroon hover:underline"
                onClick={clearFilters}
                type="button"
              >
                {t('clearFilters')}
              </button>
            ) : null}
          </div>
          <p className="text-xs text-ink-subtle">{t('priceNote')}</p>
        </div>
      </div>

      {showEmpty ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl bg-surface px-6 py-16 text-center shadow-card">
          <PackageOpen aria-hidden="true" className="size-9 text-ink-subtle" />
          <h3 className="font-display text-xl font-bold">{t('noResultsTitle')}</h3>
          <p className="max-w-sm text-sm text-ink-muted">{t('noResultsBody')}</p>
          {isFiltered ? (
            <Button className="mt-1" onClick={clearFilters} variant="outline">
              {t('clearFilters')}
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {/* A filter change throws the old grid away rather than leaving
                flower pots on screen under a "Sparklers" heading. */}
            {mode === 'replacing'
              ? skeletons
              : products.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    onQuickView={setQuickView}
                    priority={index < 4}
                    product={product}
                  />
                ))}

            {mode === 'appending' ? skeletons.slice(0, 4) : null}
          </div>

          <div className="mt-8 flex justify-center" ref={sentinel}>
            {failed ? (
              <div className="flex flex-col items-center gap-3 text-center">
                <p className="flex items-center gap-2 text-sm text-ink-muted">
                  <TriangleAlert aria-hidden="true" className="size-4 text-maroon" />
                  {t('loadFailed')}
                </p>
                <Button onClick={() => void load(page, products.length === 0)} variant="outline">
                  <RotateCw aria-hidden="true" className="size-4" />
                  {t('retry')}
                </Button>
              </div>
            ) : hasMore ? (
              <Button
                disabled={mode !== 'idle'}
                onClick={() => void load(page + 1, false)}
                variant="outline"
              >
                {mode === 'appending' ? t('loading') : t('loadMore')}
              </Button>
            ) : products.length > 0 ? (
              <p className="text-sm text-ink-subtle">{t('endOfList')}</p>
            ) : null}
          </div>
        </>
      )}

      {quickView ? (
        <QuickView onOpenChange={() => setQuickView(null)} open product={quickView} />
      ) : null}
    </section>
  );
}
