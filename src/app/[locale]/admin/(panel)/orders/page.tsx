import { getTranslations } from 'next-intl/server';

import { OrderList } from '@/components/admin/OrderList';
import { PageHeader } from '@/components/admin/PageHeader';
import { Pagination } from '@/components/admin/Pagination';
import { Link } from '@/i18n/navigation';
import { getAdminOrderPage } from '@/lib/admin-queries';
import { ORDER_STATUSES } from '@/lib/constants';
import { cn } from '@/lib/utils';

const STATUS_KEYS = {
  new: 'statusNew',
  contacted: 'statusContacted',
  confirmed: 'statusConfirmed',
  completed: 'statusCompleted',
  cancelled: 'statusCancelled',
} as const;

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const { status, page } = await searchParams;

  const [result, t] = await Promise.all([
    getAdminOrderPage(status, Number.parseInt(page ?? '1', 10)),
    getTranslations('admin'),
  ]);

  function hrefFor(nextStatus?: string, nextPage?: number) {
    const params = new URLSearchParams();
    if (nextStatus) params.set('status', nextStatus);
    if (nextPage && nextPage > 1) params.set('page', String(nextPage));
    const query = params.toString();
    return `/admin/orders${query ? `?${query}` : ''}`;
  }

  const chip =
    'whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-colors';

  return (
    <>
      <PageHeader subtitle={t('ordersSubtitle')} title={t('ordersTitle')} />

      <nav aria-label={t('orderStatus')} className="rail mb-5">
        <Link
          className={cn(
            chip,
            !status
              ? 'bg-maroon text-maroon-foreground'
              : 'bg-surface text-ink-muted shadow-card hover:text-maroon'
          )}
          href={hrefFor()}
        >
          {t('filterAll')}
        </Link>
        {ORDER_STATUSES.map((value) => (
          <Link
            className={cn(
              chip,
              status === value
                ? 'bg-maroon text-maroon-foreground'
                : 'bg-surface text-ink-muted shadow-card hover:text-maroon'
            )}
            href={hrefFor(value)}
            key={value}
          >
            {t(STATUS_KEYS[value])}
          </Link>
        ))}
      </nav>

      <OrderList orders={result.items} />

      <Pagination
        buildHref={(nextPage) => hrefFor(status, nextPage)}
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        totalPages={result.totalPages}
      />
    </>
  );
}
