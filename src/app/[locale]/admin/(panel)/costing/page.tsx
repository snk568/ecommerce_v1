import { getTranslations } from 'next-intl/server';

import { PageHeader } from '@/components/admin/PageHeader';
import { PriceGuide } from '@/components/admin/PriceGuide';
import { getCostingSheet } from '@/lib/costing-queries';

export default async function AdminCostingPage() {
  const [sheet, t] = await Promise.all([getCostingSheet(), getTranslations('admin')]);

  return (
    <>
      <PageHeader subtitle={t('costingSubtitle')} title={t('costingTitle')} />
      <PriceGuide sheet={sheet} />
    </>
  );
}
