'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { BilingualField } from '@/components/admin/BilingualField';
import { ImageUploader } from '@/components/admin/ImageUploader';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { useRouter } from '@/i18n/navigation';
import { apiRequest } from '@/lib/admin-client';
import { deriveDiscountPercent, formatINR, fromPaise, toPaise } from '@/lib/money';

import type { StoredImage } from '@/lib/db/types';
import type { AdminCategory, AdminProduct } from '@/types/catalog';

type ProductFormProps = {
  categories: AdminCategory[];
  product?: AdminProduct;
};

type State = {
  nameEn: string;
  nameTa: string;
  descriptionEn: string;
  descriptionTa: string;
  contentEn: string;
  contentTa: string;
  category: string;
  sellingPrice: string;
  factoryPrice: string;
  discountPercent: string;
  images: StoredImage[];
  inStock: boolean;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
};

function initialState(product?: AdminProduct, firstCategory?: string): State {
  return {
    nameEn: product?.name.en ?? '',
    nameTa: product?.name.ta ?? '',
    descriptionEn: product?.description?.en ?? '',
    descriptionTa: product?.description?.ta ?? '',
    contentEn: product?.content?.en ?? '',
    contentTa: product?.content?.ta ?? '',
    category: product?.categoryId ?? firstCategory ?? '',
    sellingPrice: product ? String(fromPaise(product.sellingPrice)) : '',
    factoryPrice: product?.factoryPrice ? String(fromPaise(product.factoryPrice)) : '',
    discountPercent: product?.discountPercent ? String(product.discountPercent) : '',
    images: product?.images ?? [],
    inStock: product?.inStock ?? true,
    isFeatured: product?.isFeatured ?? false,
    isActive: product?.isActive ?? true,
    sortOrder: product?.sortOrder ?? 0,
  };
}

export function ProductForm({ categories, product }: ProductFormProps) {
  const t = useTranslations('admin');
  const te = useTranslations('errors');
  const tc = useTranslations('common');
  const router = useRouter();

  const [state, setState] = useState<State>(() => initialState(product, categories[0]?.id));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof State>(key: K, value: State[K]) {
    setState((current) => ({ ...current, [key]: value }));
  }

  /**
   * Live answer to "what will the customer actually see?". Factory price is
   * optional, and the two outcomes look very different on a card, so the form
   * says which one this product is heading for rather than leaving it to be
   * discovered after saving.
   */
  const preview = useMemo(() => {
    const selling = Number(state.sellingPrice);
    const factory = Number(state.factoryPrice);

    if (!selling || Number.isNaN(selling)) return null;

    if (!state.factoryPrice.trim() || Number.isNaN(factory) || factory <= selling) {
      return { kind: 'plain' as const, text: formatINR(toPaise(selling)) };
    }

    const typed = Number(state.discountPercent);
    const percent =
      state.discountPercent.trim() && !Number.isNaN(typed)
        ? Math.round(typed)
        : deriveDiscountPercent(toPaise(factory), toPaise(selling));

    return { kind: 'discounted' as const, percent };
  }, [state.sellingPrice, state.factoryPrice, state.discountPercent]);

  async function save() {
    setError(null);

    if (!state.nameEn.trim() || !state.nameTa.trim()) return setError(te('required'));
    if (!state.category) return setError(te('required'));

    const selling = Number(state.sellingPrice);
    if (!state.sellingPrice.trim() || Number.isNaN(selling)) return setError(te('required'));

    const factory = state.factoryPrice.trim() ? Number(state.factoryPrice) : null;
    if (factory !== null && (Number.isNaN(factory) || factory < selling)) {
      return setError(te('factoryBelowSelling'));
    }

    const hasDescription = state.descriptionEn.trim() && state.descriptionTa.trim();
    const hasContent = state.contentEn.trim() && state.contentTa.trim();

    setSaving(true);

    const body = {
      name: { en: state.nameEn.trim(), ta: state.nameTa.trim() },
      description: hasDescription
        ? { en: state.descriptionEn.trim(), ta: state.descriptionTa.trim() }
        : undefined,
      content: hasContent ? { en: state.contentEn.trim(), ta: state.contentTa.trim() } : undefined,
      category: state.category,
      sellingPrice: selling,
      factoryPrice: factory,
      discountPercent: state.discountPercent.trim() ? Number(state.discountPercent) : null,
      images: state.images,
      inStock: state.inStock,
      isFeatured: state.isFeatured,
      isActive: state.isActive,
      sortOrder: state.sortOrder,
    };

    const result = product
      ? await apiRequest(`/api/admin/products/${product.id}`, { method: 'PATCH', body })
      : await apiRequest('/api/admin/products', { method: 'POST', body });

    setSaving(false);

    if (!result.ok) {
      setError(te('generic'));
      return;
    }

    toast.success(t('saved'));
    router.push('/admin/products');
    router.refresh();
  }

  return (
    <form
      className="flex max-w-3xl flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      {error ? (
        <p
          className="rounded-md border border-maroon-border bg-maroon-subtle px-3 py-2 text-sm font-medium text-maroon"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <BilingualField
        english={state.nameEn}
        hint={t('bothLanguagesHint')}
        label={t('productName')}
        onEnglishChange={(value) => update('nameEn', value)}
        onTamilChange={(value) => update('nameTa', value)}
        required
        tamil={state.nameTa}
      />

      <Field label={t('productCategory')} required>
        {(props) => (
          <Select
            onValueChange={(value) => update('category', value)}
            options={categories.map((category) => ({
              value: category.id,
              label: category.name.en,
            }))}
            value={state.category}
            {...props}
          />
        )}
      </Field>

      <BilingualField
        english={state.contentEn}
        hint={t('productContentHint')}
        label={t('productContent')}
        onEnglishChange={(value) => update('contentEn', value)}
        onTamilChange={(value) => update('contentTa', value)}
        tamil={state.contentTa}
      />

      <fieldset className="rounded-lg border border-border-strong bg-surface-subtle p-4">
        <legend className="px-1 text-sm font-bold">{t('sellingPrice')}</legend>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field hint={t('sellingPriceHint')} label={t('sellingPrice')} required>
            {(props) => (
              <Input
                inputMode="decimal"
                min="0"
                onChange={(event) => update('sellingPrice', event.target.value)}
                step="0.01"
                type="number"
                value={state.sellingPrice}
                {...props}
              />
            )}
          </Field>

          <Field hint={t('factoryPriceHint')} label={`${t('factoryPrice')} (${tc('optional')})`}>
            {(props) => (
              <Input
                inputMode="decimal"
                min="0"
                onChange={(event) => update('factoryPrice', event.target.value)}
                step="0.01"
                type="number"
                value={state.factoryPrice}
                {...props}
              />
            )}
          </Field>

          <Field
            hint={t('discountPercentHint')}
            label={`${t('discountPercent')} (${tc('optional')})`}
          >
            {(props) => (
              <Input
                disabled={!state.factoryPrice.trim()}
                inputMode="numeric"
                max="100"
                min="0"
                onChange={(event) => update('discountPercent', event.target.value)}
                type="number"
                value={state.discountPercent}
                {...props}
              />
            )}
          </Field>
        </div>

        {preview ? (
          <p
            aria-live="polite"
            className="mt-3 rounded-md border border-gold-border bg-gold-subtle px-3 py-2 text-sm font-medium"
          >
            {preview.kind === 'discounted'
              ? t('discountPreview', { percent: preview.percent })
              : t('plainPricePreview', { price: preview.text })}
          </p>
        ) : null}
      </fieldset>

      <div>
        <h2 className="mb-2 text-sm font-semibold">{t('images')}</h2>
        <ImageUploader images={state.images} onChange={(images) => update('images', images)} />
      </div>

      <BilingualField
        english={state.descriptionEn}
        label={`${t('productDescription')} (${tc('optional')})`}
        multiline
        onEnglishChange={(value) => update('descriptionEn', value)}
        onTamilChange={(value) => update('descriptionTa', value)}
        tamil={state.descriptionTa}
      />

      <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
        <Switch
          checked={state.inStock}
          hint={t('inStockHint')}
          label={t('inStock')}
          onCheckedChange={(checked) => update('inStock', checked)}
        />
        <Switch
          checked={state.isFeatured}
          label={t('featured')}
          onCheckedChange={(checked) => update('isFeatured', checked)}
        />
        <Switch
          checked={state.isActive}
          hint={t('activeHint')}
          label={t('active')}
          onCheckedChange={(checked) => update('isActive', checked)}
        />
      </div>

      <Field hint={t('sortOrderHint')} label={t('sortOrder')}>
        {(props) => (
          <Input
            className="max-w-32"
            inputMode="numeric"
            onChange={(event) => update('sortOrder', Number(event.target.value) || 0)}
            type="number"
            value={state.sortOrder}
            {...props}
          />
        )}
      </Field>

      <div className="sticky bottom-0 flex gap-2 border-t border-border bg-paper py-4">
        <Button disabled={saving} size="lg" type="submit">
          {saving ? tc('saving') : tc('save')}
        </Button>
        <Button onClick={() => router.push('/admin/products')} size="lg" variant="outline">
          {tc('cancel')}
        </Button>
      </div>
    </form>
  );
}
