'use client';

import { Eye, Sparkles } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Link } from '@/i18n/navigation';
import { pickLocalized } from '@/lib/localized';
import { getPriceDisplay } from '@/lib/money';

import { PriceTag } from './PriceTag';
import { ProductImage } from './ProductImage';
import { SelectionControl } from './SelectionControl';

import type { CatalogProduct } from '@/types/catalog';

type ProductCardProps = {
  product: CatalogProduct;
  priority?: boolean;
  onQuickView?: (product: CatalogProduct) => void;
};

export function ProductCard({ product, priority = false, onQuickView }: ProductCardProps) {
  const locale = useLocale();
  const t = useTranslations('product');

  const price = getPriceDisplay(product);

  // Both names are shown at once: the chosen language leads, the other sits
  // underneath. A shop serving Thuraiyur has customers who read one or the
  // other, and a single name would leave half of them guessing.
  const primary = pickLocalized(product.name, locale);
  const secondary = locale === 'ta' ? product.name.en : product.name.ta;
  const unit = pickLocalized(product.content, locale);

  return (
    <article className="group bg-surface shadow-card hover:shadow-card-hover flex flex-col overflow-hidden rounded-2xl transition-shadow duration-300">
      <div className="bg-surface-sunken relative aspect-square overflow-hidden">
        <Link
          aria-label={primary}
          className="relative block size-full focus-visible:outline-offset-[-4px]"
          href={`/crackers/${product.slug}`}
        >
          <ProductImage
            alt={primary}
            className="size-full transition-transform duration-500 group-hover:scale-105"
            image={product.images[0]}
            priority={priority}
            maxWidth={512}
            sizes="(max-width: 480px) 50vw, (max-width: 1024px) 33vw, 25vw"
          />
        </Link>

        <div className="pointer-events-none absolute top-2.5 left-2.5 flex max-w-[calc(100%-5.5rem)] flex-col items-start gap-1.5 sm:top-3 sm:left-3">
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

        {price.kind === 'discounted' ? (
          <Badge className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3" tone="saffron">
            {price.discountPercent}% {t('off')}
          </Badge>
        ) : null}

        {/* Quick view is pointer-only by design: on touch, tapping the image
            already opens the full product page, which is the better target. */}
        {onQuickView ? (
          <div className="pointer-events-none absolute inset-0 hidden items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:flex">
            <Button
              className="shadow-float pointer-events-auto"
              onClick={() => onQuickView(product)}
              size="sm"
              variant="outline"
            >
              <Eye aria-hidden="true" className="size-4" />
              {t('quickView')}
            </Button>
          </div>
        ) : null}
      </div>

      {/*
        A container, not a viewport breakpoint: this same card renders 2-up on a
        phone, 3-up on a tablet and 4-up on a desktop, plus again in the related
        products row. What matters is how wide the *card* is, not the screen.
      */}
      <div className="@container flex flex-1 flex-col gap-2.5 p-3 sm:p-4">
        <div className="flex-1">
          <h3 className="text-ink line-clamp-2 font-sans text-sm leading-snug font-bold">
            <Link
              className="hover:text-maroon transition-colors"
              href={`/crackers/${product.slug}`}
            >
              {primary}
            </Link>
          </h3>
          {secondary ? (
            <p
              className="text-ink-muted mt-1 line-clamp-1 text-xs italic"
              lang={locale === 'ta' ? 'en' : 'ta'}
            >
              {secondary}
            </p>
          ) : null}
        </div>

        <PriceTag factoryLabel={t('factoryPrice')} price={product} size="sm" unit={unit} />

        <SelectionControl product={product} />
      </div>
    </article>
  );
}

/** Placeholder shown while the next page of products is loading. */
export function ProductCardSkeleton() {
  return (
    <div className="bg-surface shadow-card overflow-hidden rounded-2xl">
      <div className="shimmer aspect-square" />
      <div className="flex flex-col gap-3 p-4">
        <div className="shimmer h-4 w-4/5 rounded" />
        <div className="shimmer h-3 w-3/5 rounded" />
        <div className="shimmer h-6 w-1/2 rounded" />
        <div className="shimmer h-9 w-full rounded-full" />
      </div>
    </div>
  );
}
