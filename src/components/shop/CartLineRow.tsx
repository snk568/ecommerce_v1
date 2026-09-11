'use client';

import { Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Image from 'next/image';

import { formatINR } from '@/lib/money';
import { useCart } from '@/store/cart';

import { QuantityStepper } from './QuantityStepper';

import type { CartLine } from '@/store/cart';

export function CartLineRow({ line }: { line: CartLine }) {
  const locale = useLocale();
  const t = useTranslations('cart');

  const setQuantity = useCart((state) => state.setQuantity);
  const remove = useCart((state) => state.remove);

  const name = locale === 'ta' ? line.nameTa || line.nameEn : line.nameEn;

  return (
    <li className="flex gap-3 rounded-2xl bg-surface p-3 shadow-card">
      <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-surface-sunken">
        {line.imageUrl ? (
          <Image alt="" className="object-cover" fill sizes="64px" src={line.imageUrl} />
        ) : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="line-clamp-1 text-sm font-bold">{name}</p>
            <p className="text-xs text-ink-muted">
              {formatINR(line.sellingPrice)}
              {line.unit ? ` / ${line.unit}` : ''}
            </p>
          </div>
          <p className="shrink-0 font-sans font-extrabold tracking-tight text-maroon">
            {formatINR(line.sellingPrice * line.quantity)}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2">
          <QuantityStepper
            decreaseLabel={t('decrease')}
            increaseLabel={t('increase')}
            min={1}
            onChange={(next) => setQuantity(line.productId, next)}
            quantityLabel={t('quantityFor', { name })}
            size="sm"
            value={line.quantity}
          />
          <button
            aria-label={t('removeItem', { name })}
            className="grid size-8 shrink-0 place-items-center rounded-full text-ink-subtle transition-colors hover:bg-maroon-subtle hover:text-maroon"
            onClick={() => remove(line.productId)}
            type="button"
          >
            <Trash2 aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
    </li>
  );
}
