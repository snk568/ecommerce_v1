'use client';

import { AlertTriangle, ChevronDown, Phone } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { WhatsAppIcon } from '@/components/brand/SocialIcons';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Select } from '@/components/ui/Select';
import { apiRequest } from '@/lib/admin-client';
import { ORDER_STATUSES } from '@/lib/constants';
import { formatINR } from '@/lib/money';
import { cn } from '@/lib/utils';

import type { OrderStatus } from '@/lib/constants';
import type { AdminOrder } from '@/types/catalog';

const STATUS_KEYS = {
  new: 'statusNew',
  contacted: 'statusContacted',
  confirmed: 'statusConfirmed',
  completed: 'statusCompleted',
  cancelled: 'statusCancelled',
} as const;

export function OrderList({ orders }: { orders: AdminOrder[] }) {
  const t = useTranslations('admin');
  const te = useTranslations('errors');
  const tcart = useTranslations('cart');
  const format = useFormatter();

  const [statuses, setStatuses] = useState<Record<string, string>>(() =>
    Object.fromEntries(orders.map((order) => [order.id, order.status]))
  );
  const [expanded, setExpanded] = useState<string | null>(null);

  async function changeStatus(id: string, status: string) {
    const previous = statuses[id];
    setStatuses((current) => ({ ...current, [id]: status }));

    const result = await apiRequest(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      body: { status },
    });

    if (!result.ok) {
      // Put the old value back so the list never shows a status that was not
      // actually saved.
      setStatuses((current) => ({ ...current, [id]: previous ?? 'new' }));
      toast.error(te('generic'));
      return;
    }

    toast.success(t('saved'));
  }

  if (orders.length === 0) {
    return <EmptyState body={t('noOrdersBody')} title={t('noOrdersTitle')} />;
  }

  return (
    <ul className="flex flex-col gap-3">
      {orders.map((order) => {
        const status = statuses[order.id] ?? order.status;
        const isOpen = expanded === order.id;

        return (
          <li
            className={cn(
              'rounded-lg border bg-surface',
              status === 'new' ? 'border-maroon-border' : 'border-border'
            )}
            key={order.id}
          >
            <div className="flex flex-wrap items-start gap-x-4 gap-y-2 p-4">
              <div className="min-w-0">
                <p className="font-sans text-lg font-bold tracking-tight">{order.orderNumber}</p>
                <p className="text-sm text-ink-muted">
                  {format.dateTime(new Date(order.createdAt), 'withTime')}
                </p>
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-semibold">{order.customer.name}</p>
                <p className="text-sm text-ink-muted">+91 {order.customer.phone}</p>
                {order.customer.city ? (
                  <p className="text-sm text-ink-subtle">{order.customer.city}</p>
                ) : null}
              </div>

              <div className="text-right">
                <p className="font-sans text-lg font-extrabold tracking-tight tabular-nums">
                  {formatINR(order.subtotal)}
                </p>
                <p className="text-sm text-ink-muted">
                  {t('orderItems')}: {order.itemCount}
                </p>
              </div>

              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                <Select
                  className="h-10 w-40"
                  onValueChange={(value) => void changeStatus(order.id, value)}
                  options={ORDER_STATUSES.map((value: OrderStatus) => ({
                    value,
                    label: t(STATUS_KEYS[value]),
                  }))}
                  value={status}
                />

                <Button asChild size="sm" variant="green">
                  <a
                    href={`https://wa.me/91${order.customer.phone}`}
                    rel="noreferrer noopener"
                    target="_blank"
                  >
                    <WhatsAppIcon className="size-4" />
                    {t('whatsappCustomer')}
                  </a>
                </Button>

                <Button asChild size="sm" variant="outline">
                  <a href={`tel:+91${order.customer.phone}`}>
                    <Phone aria-hidden="true" className="size-4" />
                    {t('callCustomer')}
                  </a>
                </Button>
              </div>
            </div>

            {!order.emailSent ? (
              <p className="flex items-start gap-2 border-t border-border bg-gold-subtle px-4 py-2 text-sm">
                <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>
                  {t('emailNotSent')}
                  {order.emailError ? (
                    <span className="block text-xs text-ink-muted">{order.emailError}</span>
                  ) : null}
                </span>
              </p>
            ) : null}

            {/* Only meaningful once automatic sending is switched on; in
                deep-link mode the customer delivers the message themselves. */}
            {order.telegramError ? (
              <p className="flex items-start gap-2 border-t border-border bg-gold-subtle px-4 py-2 text-sm">
                <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>
                  {t('telegramNotSent')}
                  <span className="block text-xs text-ink-muted">{order.telegramError}</span>
                </span>
              </p>
            ) : null}

            {order.whatsappError ? (
              <p className="flex items-start gap-2 border-t border-border bg-gold-subtle px-4 py-2 text-sm">
                <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>
                  {t('whatsappNotSent')}
                  <span className="block text-xs text-ink-muted">{order.whatsappError}</span>
                </span>
              </p>
            ) : null}

            <button
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-sm font-semibold text-ink-muted hover:bg-surface-subtle"
              onClick={() => setExpanded(isOpen ? null : order.id)}
              type="button"
            >
              {t('orderItems')} ({order.items.length})
              <ChevronDown
                aria-hidden="true"
                className={cn('size-4 transition-transform', isOpen && 'rotate-180')}
              />
            </button>

            {isOpen ? (
              <div className="border-t border-border px-4 py-3">
                <ul className="flex flex-col gap-2">
                  {order.items.map((item, index) => (
                    <li
                      className="flex items-start justify-between gap-3 text-sm"
                      key={`${item.nameEn}-${index}`}
                    >
                      <span>
                        {item.nameEn}
                        {item.contentEn ? (
                          <span className="text-ink-muted"> ({item.contentEn})</span>
                        ) : null}
                        <span className="text-ink-muted"> × {item.quantity}</span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">
                        {formatINR(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                {order.customer.address ? (
                  <p className="mt-3 border-t border-border pt-3 text-sm">
                    <span className="text-ink-muted">{order.customer.address}</span>
                  </p>
                ) : null}

                {order.customer.notes ? (
                  <p className="mt-2 rounded-md bg-gold-subtle px-3 py-2 text-sm">
                    {order.customer.notes}
                  </p>
                ) : null}

                {order.savings > 0 ? (
                  <p className="mt-3 text-sm text-green">
                    {tcart('savingsLabel')} {formatINR(order.savings)}
                  </p>
                ) : null}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
