import { ArrowRight, Circle, CircleCheck } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { PageHeader } from '@/components/admin/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Link } from '@/i18n/navigation';
import { getSession } from '@/lib/auth/guard';
import { getDashboardStats } from '@/lib/admin-queries';
import { formatINR } from '@/lib/money';

export default async function DashboardPage() {
  const [stats, session, t] = await Promise.all([
    getDashboardStats(),
    getSession(),
    getTranslations('admin'),
  ]);

  const setup = [
    { done: stats.categories > 0, label: t('setupCategories'), href: '/admin/categories' },
    { done: stats.products > 0, label: t('setupProducts'), href: '/admin/products' },
    { done: stats.hasWhatsapp, label: t('setupSettings'), href: '/admin/settings' },
  ];

  const outstanding = setup.filter((step) => !step.done);

  const cards = [
    { label: t('statProducts'), value: stats.products, href: '/admin/products' },
    { label: t('statCategories'), value: stats.categories, href: '/admin/categories' },
    { label: t('statNewOrders'), value: stats.newOrders, href: '/admin/orders?status=new' },
    { label: t('statAllOrders'), value: stats.totalOrders, href: '/admin/orders' },
  ];

  return (
    <>
      <PageHeader
        subtitle={session ? t('welcome', { name: session.name }) : undefined}
        title={t('dashboardTitle')}
      />

      {/*
        The checklist only appears while something is genuinely missing. A
        permanent "all done" panel would be noise on every visit after the
        first week.
      */}
      {outstanding.length > 0 ? (
        <section className="mb-6 rounded-lg border border-gold-border bg-gold-subtle p-5">
          <h2 className="text-lg">{t('setupTitle')}</h2>
          <p className="mt-1 text-sm text-ink-muted">{t('setupBody')}</p>
          <ul className="mt-4 flex flex-col gap-2">
            {setup.map((step) => (
              <li key={step.href}>
                <Link
                  className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm font-medium hover:bg-surface"
                  href={step.href}
                >
                  {step.done ? (
                    <CircleCheck aria-hidden="true" className="size-4.5 shrink-0 text-green" />
                  ) : (
                    <Circle aria-hidden="true" className="size-4.5 shrink-0 text-ink-subtle" />
                  )}
                  <span className={step.done ? 'text-ink-muted line-through' : ''}>
                    {step.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card) => (
          <Link
            className="rounded-lg border border-border-strong bg-surface p-4 transition-shadow hover:shadow-card"
            href={card.href}
            key={card.label}
          >
            <p className="text-sm text-ink-muted">{card.label}</p>
            <p className="mt-1 font-sans text-3xl font-extrabold tracking-tight tabular-nums">{card.value}</p>
          </Link>
        ))}
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-xl">{t('recentOrders')}</h2>
          <Button asChild size="sm" variant="ghost">
            <Link href="/admin/orders">
              {t('navOrders')}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        </div>

        {stats.recentOrders.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border-strong bg-surface-subtle px-4 py-8 text-center text-sm text-ink-muted">
            {t('noOrdersYet')}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {stats.recentOrders.map((order) => (
              <li key={order.id}>
                <Link
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-surface px-4 py-3 hover:border-border-strong"
                  href={`/admin/orders?highlight=${order.id}`}
                >
                  <span className="font-sans font-bold tracking-tight">{order.orderNumber}</span>
                  <span className="text-sm text-ink-muted">{order.customer.name}</span>
                  <span className="ml-auto font-semibold tabular-nums">
                    {formatINR(order.subtotal)}
                  </span>
                  <Badge tone={order.status === 'new' ? 'maroon' : 'neutral'}>
                    {t(statusKey(order.status))}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function statusKey(status: string) {
  const map = {
    new: 'statusNew',
    contacted: 'statusContacted',
    confirmed: 'statusConfirmed',
    completed: 'statusCompleted',
    cancelled: 'statusCancelled',
  } as const;
  return map[status as keyof typeof map] ?? 'statusNew';
}
