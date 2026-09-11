import { getTranslations } from 'next-intl/server';

import { PageHeader } from '@/components/admin/PageHeader';
import { ProductForm } from '@/components/admin/ProductForm';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Link } from '@/i18n/navigation';
import { getAdminCategories } from '@/lib/admin-queries';

export default async function NewProductPage() {
  const [categories, t] = await Promise.all([getAdminCategories(), getTranslations('admin')]);

  return (
    <>
      <PageHeader title={t('newProduct')} />

      {/* A product cannot exist without a category, so say so rather than
          offering an empty dropdown. */}
      {categories.length === 0 ? (
        <EmptyState
          action={
            <Button asChild>
              <Link href="/admin/categories">{t('newCategory')}</Link>
            </Button>
          }
          body={t('noCategoriesBody')}
          title={t('noCategoriesTitle')}
        />
      ) : (
        <ProductForm categories={categories} />
      )}
    </>
  );
}
