import { Sparkles } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { Breadcrumb } from '@/components/shop/Breadcrumb';
import { SelectionControl } from '@/components/shop/SelectionControl';
import { StickyBuyBar } from '@/components/shop/StickyBuyBar';
import { ProductCard } from '@/components/shop/ProductCard';
import { ProductGallery } from '@/components/shop/ProductGallery';
import { PriceTag } from '@/components/shop/PriceTag';
import { Badge } from '@/components/ui/Badge';
import { Link } from '@/i18n/navigation';
import { pickLocalized } from '@/lib/localized';
import { formatINR, getPriceDisplay } from '@/lib/money';
import { getProductBySlug, getRelatedProducts } from '@/lib/queries';

import type { Metadata } from 'next';

export const revalidate = 3600;

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};

  const name = pickLocalized(product.name, locale);
  const description = pickLocalized(product.description, locale);
  const image = product.images[0];

  return {
    title: name,
    description: description || undefined,
    openGraph: {
      title: name,
      description: description || undefined,
      images: image ? [{ url: image.url, width: image.width, height: image.height }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const locale = await getLocale();

  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [related, t] = await Promise.all([
    getRelatedProducts(product.categoryId, product.id, 4),
    getTranslations('product'),
  ]);

  const primary = pickLocalized(product.name, locale);
  const secondary = locale === 'ta' ? product.name.en : product.name.ta;
  const description = pickLocalized(product.description, locale);
  const unit = pickLocalized(product.content, locale);
  const categoryName = pickLocalized(product.categoryName, locale);
  const price = getPriceDisplay(product);

  return (
    <div className="container-page py-8">
      <Breadcrumb
        items={[
          { label: t('breadcrumbHome'), href: '/' },
          { label: categoryName, href: `/?category=${product.categorySlug}#catalog` },
          { label: primary },
        ]}
        label={t('breadcrumbLabel')}
      />

      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-14">
        <ProductGallery alt={primary} images={product.images} />

        <div>
          <Link
            className="text-sm font-bold text-maroon hover:underline"
            href={`/?category=${product.categorySlug}#catalog`}
          >
            {categoryName}
          </Link>

          <h1 className="mt-2 font-sans text-3xl font-extrabold tracking-tight sm:text-4xl">{primary}</h1>
          {secondary ? (
            <p className="mt-2 text-lg italic text-ink-muted" lang={locale === 'ta' ? 'en' : 'ta'}>
              {secondary}
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Badge size="md" tone={product.inStock ? 'green' : 'neutral'}>
              {product.inStock ? t('inStock') : t('outOfStock')}
            </Badge>
            {product.isFeatured ? (
              <Badge size="md" tone="gold">
                <Sparkles aria-hidden="true" className="size-3" />
                {t('featured')}
              </Badge>
            ) : null}
            {price.kind === 'discounted' ? (
              <Badge size="md" tone="saffron">
                {price.discountPercent}% {t('off')}
              </Badge>
            ) : null}
          </div>

          <div className="mt-6">
            <PriceTag factoryLabel={t('factoryPrice')} price={product} size="lg" unit={unit} />
            {price.kind === 'discounted' ? (
              <p className="mt-1.5 text-sm font-semibold text-green">
                {t('youSave', { amount: formatINR(price.savings) })}
              </p>
            ) : null}
          </div>

          <div className="mt-7">
            <SelectionControl layout="wide" product={product} size="md" />
          </div>

          {description ? (
            <div className="mt-9 border-t border-border pt-7">
              <h2 className="font-display text-lg font-bold">{t('description')}</h2>
              <p className="mt-2.5 leading-relaxed text-ink-muted">{description}</p>
            </div>
          ) : null}
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-16">
          <h2 className="text-2xl">{t('relatedTitle', { category: categoryName })}</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}

      <StickyBuyBar product={product} />
    </div>
  );
}
