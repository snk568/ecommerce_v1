import { getTranslations } from 'next-intl/server';

import { CategoryManager } from '@/components/admin/CategoryManager';
import { PageHeader } from '@/components/admin/PageHeader';
import { getAdminCategories } from '@/lib/admin-queries';

export default async function AdminCategoriesPage() {
  const [categories, t] = await Promise.all([getAdminCategories(), getTranslations('admin')]);

  return (
    <>
      <PageHeader subtitle={t('categoriesSubtitle')} title={t('categoriesTitle')} />
      <CategoryManager categories={categories} />
    </>
  );
}
