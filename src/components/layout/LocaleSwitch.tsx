'use client';

import { Globe } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Suspense, useTransition } from 'react';

import { usePathname, useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

import type { Locale } from '@/lib/constants';

const OPTIONS: Array<{ value: Locale; label: string; full: string }> = [
  { value: 'en', label: 'EN', full: 'English' },
  { value: 'ta', label: 'தமிழ்', full: 'Tamil' },
];

const SHELL = 'inline-flex items-center gap-1 rounded-full bg-surface p-1 pl-3 shadow-card';

/**
 * Two buttons rather than a dropdown: there are only two languages, and someone
 * who cannot read the current one should not have to open a menu labelled in it
 * to escape.
 *
 * The Suspense boundary lives here rather than at each call site. `useSearchParams`
 * opts a client component out of prerendering, and without a boundary that
 * failure surfaces as a build error on whichever page happens to include the
 * header — a long way from the cause.
 */
export function LocaleSwitch() {
  return (
    <Suspense fallback={<LocaleSwitchButtons />}>
      <LocaleSwitchWithQuery />
    </Suspense>
  );
}

/** Switches locale while carrying the current filters across. */
function LocaleSwitchWithQuery() {
  const pathname = usePathname();
  const params = useSearchParams();

  const query = params.toString();
  return <LocaleSwitchButtons target={query ? `${pathname}?${query}` : pathname} />;
}

/**
 * Also the prerendered fallback, where the query string is not yet known. It
 * falls back to the path alone, which is correct — just without the filters.
 */
function LocaleSwitchButtons({ target }: { target?: string }) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div aria-label="Language" className={cn(SHELL, pending && 'opacity-60')} role="group">
      <Globe aria-hidden="true" className="size-4 shrink-0 text-ink-subtle" />
      {OPTIONS.map((option) => {
        const isActive = option.value === locale;
        return (
          <button
            aria-current={isActive ? 'true' : undefined}
            className={cn(
              'rounded-full px-3 py-1.5 text-xs font-bold transition-colors',
              isActive ? 'bg-maroon text-maroon-foreground' : 'text-ink-muted hover:text-maroon'
            )}
            key={option.value}
            lang={option.value}
            onClick={() =>
              startTransition(() => {
                router.replace(target ?? pathname, { locale: option.value });
              })
            }
            title={option.full}
            type="button"
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
