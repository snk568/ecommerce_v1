'use client';

import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { useOverflow } from '@/hooks/useOverflow';
import { pickLocalized } from '@/lib/localized';
import { cn } from '@/lib/utils';

import type { CatalogCategory } from '@/types/catalog';

type CategoryFilterProps = {
  categories: CatalogCategory[];
  activeSlug?: string;
  onChange: (slug?: string) => void;
};

/**
 * A single row of pills that scrolls sideways when it overflows.
 *
 * Every label is `whitespace-nowrap` — letting "Flower Pots" wrap onto two
 * lines made the row ragged and doubled its height. The scrollbar is hidden and
 * replaced with a fade plus arrow buttons that appear only on the side where
 * there is actually more to see.
 */
export function CategoryFilter({ categories, activeSlug, onChange }: CategoryFilterProps) {
  const locale = useLocale();
  const t = useTranslations('catalogue');
  const { ref, overflow } = useOverflow<HTMLDivElement>();

  function scrollBy(direction: -1 | 1) {
    ref.current?.scrollBy({ left: direction * 280, behavior: 'smooth' });
  }

  const pill = [
    'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2.5',
    'text-sm font-semibold transition-all duration-200',
    'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus-ring',
  ];

  const arrow = [
    'absolute top-1/2 z-10 hidden size-9 -translate-y-1/2 place-items-center rounded-full',
    'bg-surface text-ink shadow-card transition-colors hover:text-maroon md:grid',
  ];

  return (
    <nav aria-label={t('filterByCategory')} className="relative">
      {overflow.start ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-[5] w-12 bg-gradient-to-r from-paper to-transparent"
          />
          <button
            aria-label={t('scrollLeft')}
            className={cn(arrow, '-left-1')}
            onClick={() => scrollBy(-1)}
            type="button"
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </button>
        </>
      ) : null}

      <div className="rail" ref={ref}>
        <button
          aria-pressed={!activeSlug}
          className={cn(
            pill,
            !activeSlug
              ? 'bg-maroon text-maroon-foreground shadow-card'
              : 'bg-surface text-ink-muted shadow-card hover:text-maroon'
          )}
          onClick={() => onChange(undefined)}
          type="button"
        >
          <Sparkles aria-hidden="true" className="size-4" />
          {t('allCrackers')}
        </button>

        {categories.map((category) => {
          const isActive = category.slug === activeSlug;
          return (
            <button
              aria-pressed={isActive}
              className={cn(
                pill,
                isActive
                  ? 'bg-maroon text-maroon-foreground shadow-card'
                  : 'bg-surface text-ink-muted shadow-card hover:text-maroon'
              )}
              key={category.id}
              onClick={() => onChange(category.slug)}
              type="button"
            >
              {pickLocalized(category.name, locale)}
            </button>
          );
        })}
      </div>

      {overflow.end ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-[5] w-12 bg-gradient-to-l from-paper to-transparent"
          />
          <button
            aria-label={t('scrollRight')}
            className={cn(arrow, '-right-1')}
            onClick={() => scrollBy(1)}
            type="button"
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </button>
        </>
      ) : null}
    </nav>
  );
}
