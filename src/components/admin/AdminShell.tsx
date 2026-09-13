'use client';

import {
  Boxes,
  Calculator,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Store,
  Tags,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

import { LogoMark } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { useCloseOnNavigate } from '@/hooks/useCloseOnNavigate';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { apiRequest } from '@/lib/admin-client';
import { cn } from '@/lib/utils';

import type { ReactNode } from 'react';

const NAV = [
  { href: '/admin', key: 'navDashboard', Icon: LayoutDashboard, exact: true },
  { href: '/admin/products', key: 'navProducts', Icon: Boxes, exact: false },
  { href: '/admin/categories', key: 'navCategories', Icon: Tags, exact: false },
  { href: '/admin/orders', key: 'navOrders', Icon: ClipboardList, exact: false },
  { href: '/admin/costing', key: 'navCosting', Icon: Calculator, exact: false },
  { href: '/admin/settings', key: 'navSettings', Icon: Settings, exact: false },
] as const;

export function AdminShell({ children, name }: { children: ReactNode; name: string }) {
  const t = useTranslations('admin');
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useCloseOnNavigate(pathname);

  async function signOut() {
    await apiRequest('/api/admin/logout', { method: 'POST' });
    router.replace('/admin/login');
    router.refresh();
  }

  const links = (
    <ul className="flex flex-col gap-1">
      {NAV.map(({ href, key, Icon, exact }) => {
        const isActive = exact ? pathname === href : pathname.startsWith(href);
        return (
          <li key={href}>
            <Link
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors',
                isActive
                  ? 'bg-ink text-ink-inverse'
                  : 'text-ink-muted hover:bg-surface-sunken hover:text-ink'
              )}
              href={href}
            >
              <Icon aria-hidden="true" className="size-4.5 shrink-0" />
              {t(key)}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="bg-paper flex min-h-dvh flex-col lg:flex-row">
      <header className="border-border bg-surface flex items-center gap-2 border-b px-4 py-3 lg:hidden">
        <LogoMark className="size-8" />
        <span className="font-display mr-auto font-bold">{t('navDashboard')}</span>
        <ThemeToggle />
        <button
          aria-expanded={open}
          aria-label={t('openMenu')}
          className="hover:bg-surface-sunken grid size-11 place-items-center rounded-md"
          onClick={() => setOpen((value) => !value)}
          type="button"
        >
          {open ? (
            <X aria-hidden="true" className="size-5" />
          ) : (
            <Menu aria-hidden="true" className="size-5" />
          )}
        </button>
      </header>

      <aside
        className={cn(
          'border-border bg-surface border-b px-4 py-4 lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0',
          open ? 'block' : 'hidden lg:block'
        )}
      >
        <div className="mb-5 hidden items-center gap-2.5 lg:flex">
          <LogoMark className="size-9" />
          <div className="flex min-w-0 flex-col">
            <span className="font-display truncate text-sm font-bold">{name}</span>
            <span className="text-ink-subtle text-xs">{t('navSettings')}</span>
          </div>
          <ThemeToggle />
        </div>

        <nav aria-label={t('navDashboard')}>{links}</nav>

        <div className="border-border mt-5 flex flex-col gap-1 border-t pt-4">
          <Link
            className="text-ink-muted hover:bg-surface-sunken hover:text-ink flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold"
            href="/"
          >
            <Store aria-hidden="true" className="size-4.5" />
            {t('backToShop')}
          </Link>
          <button
            className="text-ink-muted hover:bg-maroon-subtle hover:text-maroon flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold"
            onClick={() => void signOut()}
            type="button"
          >
            <LogOut aria-hidden="true" className="size-4.5" />
            {t('signOut')}
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
