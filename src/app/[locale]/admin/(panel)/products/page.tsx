import { Plus, Search } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { PageHeader } from '@/components/admin/PageHeader';
import { Pagination } from '@/components/admin/Pagination';
import { ProductList } from '@/components/admin/ProductList';
import { Button } from '@/components/ui/Button';
import { Link } from '@/i18n/navigation';
import { getAdminCategories, getAdminProductPage } from '@/lib/admin-queries';
import { cn } from '@/lib/utils';

import type { AdminProductQuery } from '@/lib/admin-queries';

type SearchParams = Promise<{
  page?: string;
  q?: string;
  category?: string;
  status?: string;
}>;

const STATUSES: Array<{ value: NonNullable<AdminProductQuery['status']>; key: string }> = [
  { value: 'all', key: 'filterAll' },
  { value: 'featured', key: 'featured' },
  { value: 'out-of-stock', key: 'outOfStockFilter' },
  { value: 'hidden', key: 'hiddenFilter' },
];

export default async function AdminProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  const status = STATUSES.some((entry) => entry.value === params.status)
    ? (params.status as AdminProductQuery['status'])
    : 'all';

  const [result, categories, t] = await Promise.all([
    getAdminProductPage({
      page: Number.parseInt(params.page ?? '1', 10),
      search: params.q,
      categoryId: params.category,
      status,
    }),
    getAdminCategories(),
    getTranslations('admin'),
  ]);

  /** Keeps the current filters when only the page changes. */
  function hrefFor(overrides: Record<string, string | undefined>) {
    const next = new URLSearchParams();
    const merged = { q: params.q, category: params.category, status: params.status, ...overrides };

    for (const [key, value] of Object.entries(merged)) {
      if (value && value !== 'all') next.set(key, value);
    }

    const query = next.toString();
    return `/admin/products${query ? `?${query}` : ''}`;
  }

  const chip =
    'whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-colors';

  return (
    <>
      <PageHeader
        action={
          <Button asChild>
            <Link href="/admin/products/new">
              <Plus aria-hidden="true" className="size-4" />
              {t('newProduct')}
            </Link>
          </Button>
        }
        subtitle={t('productsSubtitle')}
        title={t('productsTitle')}
      />

      {/* A plain GET form: no client state needed, and the resulting URL is
          shareable and survives a reload. */}
      <form action="/admin/products" className="mb-4 flex flex-col gap-3 sm:flex-row" method="get">
        {params.status && params.status !== 'all' ? (
          <input name="status" type="hidden" value={params.status} />
        ) : null}

        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
          />
          <input
            aria-label={t('searchProducts')}
            className="h-11 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-4 text-sm focus-visible:border-maroon focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-focus-ring"
            defaultValue={params.q ?? ''}
            name="q"
            placeholder={t('searchProductsPlaceholder')}
            type="search"
          />
        </div>

        <select
          aria-label={t('productCategory')}
          className="h-11 rounded-xl border border-border-strong bg-surface px-3 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-focus-ring"
          defaultValue={params.category ?? ''}
          name="category"
        >
          <option value="">{t('allCategories')}</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name.en}
            </option>
          ))}
        </select>

        <Button size="md" type="submit" variant="outline">
          {t('applyFilters')}
        </Button>
      </form>

      <nav aria-label={t('orderStatus')} className="rail mb-5">
        {STATUSES.map((entry) => (
          <Link
            className={cn(
              chip,
              (params.status ?? 'all') === entry.value
                ? 'bg-maroon text-maroon-foreground'
                : 'bg-surface text-ink-muted shadow-card hover:text-maroon'
            )}
            href={hrefFor({ status: entry.value, page: undefined })}
            key={entry.value}
          >
            {t(entry.key)}
          </Link>
        ))}
      </nav>

      <ProductList products={result.items} />

      <Pagination
        buildHref={(page) => hrefFor({ page: page === 1 ? undefined : String(page) })}
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        totalPages={result.totalPages}
      />
    </>
  );
}
