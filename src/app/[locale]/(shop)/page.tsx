import { setRequestLocale } from 'next-intl/server';

import { Hero } from '@/components/home/Hero';
import { Catalog } from '@/components/shop/Catalog';
import { PAGE_SIZE, getCategories, getProductPage, getSettings } from '@/lib/queries';

import type { CatalogFilters } from '@/components/shop/Catalog';
import type { ProductSort } from '@/lib/queries';

const SORTS: ProductSort[] = ['featured', 'price-asc', 'price-desc', 'name'];

/**
 * Rendered per request, never at build.
 *
 * The locale layout has `generateStaticParams`, so without this Next executes
 * this page during the build to work out whether it could be static — which
 * opens a database connection from the build machine. That makes every deploy
 * depend on the database being reachable from wherever the build happens to
 * run, and it fails on a host with no fixed outbound IP.
 *
 * It is also simply what this page is: a live catalogue whose prices and stock
 * the shop owner edits and expects to see immediately. There is nothing here
 * worth freezing at build time.
 */
export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    category?: string;
    q?: string;
    sort?: string;
    inStock?: string;
  }>;
};

/**
 * Hero and catalogue on one page, which is how this trade actually shops — no
 * navigating between a landing page and a product list.
 *
 * Every filter is read from the URL here, not just the category. The catalogue
 * writes all four into the address bar as you use it, so a link someone shares
 * or bookmarks has to render the same list on the way back in — previously only
 * the category survived and the rest silently reset.
 */
export default async function HomePage({ params, searchParams }: Props) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  const filters: CatalogFilters = {
    category: query.category,
    search: query.q ?? '',
    sort: SORTS.includes(query.sort as ProductSort) ? (query.sort as ProductSort) : 'featured',
    inStockOnly: query.inStock === '1',
  };

  const [settings, categories, firstPage] = await Promise.all([
    getSettings(),
    getCategories(),
    getProductPage({
      categorySlug: filters.category,
      search: filters.search,
      sort: filters.sort,
      inStockOnly: filters.inStockOnly,
    }),
  ]);

  return (
    <>
      <Hero settings={settings} />

      <div className="container-page py-8 sm:py-10">
        <Catalog
          categories={categories}
          initialFilters={filters}
          initialHasMore={firstPage.hasMore}
          initialProducts={firstPage.products}
          initialTotal={firstPage.total ?? 0}
          pageSize={PAGE_SIZE}
        />
      </div>
    </>
  );
}
