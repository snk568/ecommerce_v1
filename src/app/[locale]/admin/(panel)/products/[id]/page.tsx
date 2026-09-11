import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { PageHeader } from '@/components/admin/PageHeader';
import { ProductForm } from '@/components/admin/ProductForm';
import { getAdminCategories, getAdminProduct } from '@/lib/admin-queries';

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [product, categories, t] = await Promise.all([
    getAdminProduct(id),
    getAdminCategories(),
    getTranslations('admin'),
  ]);

  if (!product) notFound();

  return (
    <>
      <PageHeader subtitle={product.name.en} title={t('editProduct')} />
      <ProductForm categories={categories} product={product} />
    </>
  );
}
