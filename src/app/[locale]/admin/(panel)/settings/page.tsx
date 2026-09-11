import { getTranslations } from 'next-intl/server';

import { PageHeader } from '@/components/admin/PageHeader';
import { SettingsForm } from '@/components/admin/SettingsForm';
import { connectToDatabase } from '@/lib/db/mongoose';
import { Settings } from '@/lib/models/Settings';
import { getSettings } from '@/lib/queries';

export default async function AdminSettingsPage() {
  await connectToDatabase();

  const [settings, stored, t] = await Promise.all([
    getSettings(),
    // adminEmails is deliberately absent from the public ShopSettings type, so
    // it is read separately here rather than leaking into every page.
    Settings.findById('settings').select('adminEmails').lean<{ adminEmails?: string[] } | null>(),
    getTranslations('admin'),
  ]);

  return (
    <>
      <PageHeader subtitle={t('settingsSubtitle')} title={t('settingsTitle')} />
      <SettingsForm adminEmails={stored?.adminEmails ?? []} settings={settings} />
    </>
  );
}
