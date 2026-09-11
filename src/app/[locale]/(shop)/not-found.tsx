import { getTranslations } from 'next-intl/server';

import { Button } from '@/components/ui/Button';
import { Link } from '@/i18n/navigation';

export default async function NotFound() {
  const t = await getTranslations('errors');

  return (
    <div className="container-page flex max-w-lg flex-col items-center py-20 text-center">
      <p className="font-sans text-6xl font-extrabold tracking-tight text-maroon">404</p>
      <h1 className="mt-3 text-2xl">{t('pageNotFoundTitle')}</h1>
      <p className="mt-2 text-ink-muted">{t('pageNotFoundBody')}</p>
      <Button asChild className="mt-6">
        <Link href="/">{t('goHome')}</Link>
      </Button>
    </div>
  );
}
