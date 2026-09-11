import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

type PaginationProps = {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  /** The page owns URL construction so existing filters survive a page change. */
  buildHref: (page: number) => string;
};

/**
 * Builds the visible page window: always the first and last page, the current
 * one with a neighbour either side, and an ellipsis across whatever that skips.
 * Keeps the control a fixed width whether there are three pages or three
 * hundred.
 */
function pageWindow(page: number, totalPages: number): Array<number | 'gap'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set([1, totalPages, page, page - 1, page + 1]);
  const visible = [...pages].filter((value) => value >= 1 && value <= totalPages).sort((a, b) => a - b);

  const withGaps: Array<number | 'gap'> = [];
  let previous = 0;

  for (const value of visible) {
    if (previous && value - previous > 1) withGaps.push('gap');
    withGaps.push(value);
    previous = value;
  }

  return withGaps;
}

/**
 * Numbered pages, not infinite scroll. An admin working through enquiries needs
 * to know where they are and to come back to the same place after opening one —
 * both of which a scroll position loses.
 */
export function Pagination({ page, totalPages, total, pageSize, buildHref }: PaginationProps) {
  const t = useTranslations('admin');

  if (total === 0) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  const step =
    'inline-flex h-10 min-w-10 items-center justify-center gap-1 rounded-full px-3 text-sm font-semibold transition-colors';

  return (
    <nav
      aria-label={t('paginationLabel')}
      className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row"
    >
      <p className="text-sm text-ink-muted">{t('paginationRange', { from, to, total })}</p>

      {totalPages > 1 ? (
        <div className="flex items-center gap-1">
          {page > 1 ? (
            <Link
              aria-label={t('paginationPrevious')}
              className={cn(step, 'text-ink-muted hover:bg-surface-sunken hover:text-maroon')}
              href={buildHref(page - 1)}
              rel="prev"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </Link>
          ) : (
            <span aria-hidden="true" className={cn(step, 'opacity-30')}>
              <ChevronLeft className="size-4" />
            </span>
          )}

          {pageWindow(page, totalPages).map((entry, index) =>
            entry === 'gap' ? (
              <span
                aria-hidden="true"
                className="px-1 text-ink-subtle"
                key={`gap-${index}`}
              >
                &hellip;
              </span>
            ) : (
              <Link
                aria-current={entry === page ? 'page' : undefined}
                aria-label={t('paginationPage', { page: entry })}
                className={cn(
                  step,
                  entry === page
                    ? 'bg-maroon text-maroon-foreground'
                    : 'text-ink-muted hover:bg-surface-sunken hover:text-maroon'
                )}
                href={buildHref(entry)}
                key={entry}
              >
                {entry}
              </Link>
            )
          )}

          {page < totalPages ? (
            <Link
              aria-label={t('paginationNext')}
              className={cn(step, 'text-ink-muted hover:bg-surface-sunken hover:text-maroon')}
              href={buildHref(page + 1)}
              rel="next"
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          ) : (
            <span aria-hidden="true" className={cn(step, 'opacity-30')}>
              <ChevronRight className="size-4" />
            </span>
          )}
        </div>
      ) : null}
    </nav>
  );
}
