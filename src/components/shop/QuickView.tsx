'use client';

import { ArrowRight, Sparkles } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Sheet';
import { Link } from '@/i18n/navigation';
import { pickLocalized } from '@/lib/localized';
import { formatINR, getPriceDisplay } from '@/lib/money';

import { PriceTag } from './PriceTag';
import { ProductImage } from './ProductImage';
import { SelectionControl } from './SelectionControl';

import type { CatalogProduct } from '@/types/catalog';

/**
 * Adding from the grid without losing your place. The full product page is
 * still a click away for anyone who wants the gallery or a shareable link.
 */
export function QuickView({
  product,
  open,
  onOpenChange,
}: {
  product: CatalogProduct;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const locale = useLocale();
  const t = useTranslations('product');
  const tc = useTranslations('cart');

  const primary = pickLocalized(product.name, locale);
  const secondary = locale === 'ta' ? product.name.en : product.name.ta;
  const description = pickLocalized(product.description, locale);
  const unit = pickLocalized(product.content, locale);
  const price = getPriceDisplay(product);

  return (
    <Modal closeLabel={tc('close')} onOpenChange={onOpenChange} open={open} title={primary}>
      <div className="grid gap-0 sm:grid-cols-2">
        <div className="bg-surface-sunken relative aspect-square sm:rounded-l-2xl">
          <ProductImage
            alt={primary}
            className="size-full sm:rounded-l-2xl"
            image={product.images[0]}
            priority
            maxWidth={768}
            sizes="(max-width: 640px) 100vw, 384px"
          />
          <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
            {product.isFeatured ? (
              <Badge tone="gold">
                <Sparkles aria-hidden="true" className="size-3" />
                {t('featured')}
              </Badge>
            ) : null}
            <Badge tone={product.inStock ? 'green' : 'neutral'}>
              {product.inStock ? t('inStock') : t('outOfStock')}
            </Badge>
          </div>
        </div>

        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div>
            <p className="text-maroon text-xs font-semibold tracking-wide uppercase">
              {pickLocalized(product.categoryName, locale)}
            </p>
            <h2 className="mt-1.5 font-sans text-2xl leading-tight font-bold tracking-tight">
              {primary}
            </h2>
            {secondary ? (
              <p
                className="text-ink-muted mt-1 text-sm italic"
                lang={locale === 'ta' ? 'en' : 'ta'}
              >
                {secondary}
              </p>
            ) : null}
          </div>

          <div>
            <PriceTag factoryLabel={t('factoryPrice')} price={product} size="lg" unit={unit} />
            {price.kind === 'discounted' ? (
              <p className="text-green mt-1 text-sm font-semibold">
                {t('youSave', { amount: formatINR(price.savings) })}
              </p>
            ) : null}
          </div>

          {description ? (
            <p className="text-ink-muted line-clamp-4 text-sm leading-relaxed">{description}</p>
          ) : null}

          <div className="mt-auto flex flex-col gap-3 pt-2">
            <SelectionControl layout="wide" product={product} size="md" />

            <Button asChild block variant="ghost">
              <Link href={`/crackers/${product.slug}`}>
                {t('viewFullDetails')}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
