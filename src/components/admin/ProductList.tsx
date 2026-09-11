'use client';

import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/Sheet';
import { Link, useRouter } from '@/i18n/navigation';
import { apiRequest } from '@/lib/admin-client';
import { formatINR, getPriceDisplay } from '@/lib/money';

import type { AdminProduct } from '@/types/catalog';

/**
 * A table on desktop, stacked cards below `md`. The shop owner adds stock from
 * a phone in the store as often as from a desk.
 */
export function ProductList({ products }: { products: AdminProduct[] }) {
  const t = useTranslations('admin');
  const te = useTranslations('errors');
  const tc = useTranslations('common');
  const tp = useTranslations('product');
  const router = useRouter();

  const [deleting, setDeleting] = useState<AdminProduct | null>(null);

  async function confirmDelete() {
    if (!deleting) return;

    const result = await apiRequest(`/api/admin/products/${deleting.id}`, { method: 'DELETE' });

    if (!result.ok) {
      toast.error(te('generic'));
      return;
    }

    toast.success(t('saved'));
    router.refresh();
  }

  if (products.length === 0) {
    return (
      <EmptyState
        action={
          <Button asChild>
            <Link href="/admin/products/new">
              <Plus aria-hidden="true" className="size-4" />
              {t('newProduct')}
            </Link>
          </Button>
        }
        body={t('noProductsBody')}
        title={t('noProductsTitle')}
      />
    );
  }

  return (
    <>
      <ul className="flex flex-col gap-2">
        {products.map((product) => {
          const price = getPriceDisplay(product);
          const image = product.images[0];

          return (
            <li
              className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3 sm:flex-nowrap"
              key={product.id}
            >
              <div className="relative size-14 shrink-0 overflow-hidden rounded border border-border bg-surface-sunken">
                {image ? (
                  <Image alt="" className="object-cover" fill sizes="56px" src={image.url} />
                ) : null}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{product.name.en}</p>
                <p className="truncate text-sm text-ink-muted" lang="ta">
                  {product.name.ta}
                </p>
                <p className="mt-0.5 text-xs text-ink-subtle">{product.categoryName.en}</p>
              </div>

              <div className="text-right">
                <p className="font-sans font-bold tabular-nums">
                  {formatINR(price.selling)}
                </p>
                {price.kind === 'discounted' ? (
                  <p className="text-xs text-green">
                    {price.discountPercent}% {tp('off')}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {!product.isActive ? <Badge>{tc('no')}</Badge> : null}
                {!product.inStock ? <Badge tone="maroon">{tp('outOfStock')}</Badge> : null}
                {product.isFeatured ? <Badge tone="gold">{t('featured')}</Badge> : null}
              </div>

              <div className="ml-auto flex gap-1 sm:ml-0">
                <Button asChild size="sm" variant="outline">
                  <Link
                    aria-label={`${tc('edit')} ${product.name.en}`}
                    href={`/admin/products/${product.id}`}
                  >
                    <Pencil aria-hidden="true" className="size-4" />
                  </Link>
                </Button>
                <Button
                  aria-label={`${tc('delete')} ${product.name.en}`}
                  onClick={() => setDeleting(product)}
                  size="sm"
                  variant="danger"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        body={t('deleteProductBody')}
        cancelLabel={tc('cancel')}
        confirmLabel={tc('delete')}
        onConfirm={() => void confirmDelete()}
        onOpenChange={(open) => !open && setDeleting(null)}
        open={deleting !== null}
        title={t('deleteProduct')}
      />
    </>
  );
}
