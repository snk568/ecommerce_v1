'use client';

import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

import { Button } from '@/components/ui/Button';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('errors');

  useEffect(() => {
    console.error('[app] render failed', error);
  }, [error]);

  return (
    <div className="container-page flex max-w-lg flex-col items-center py-20 text-center">
      <h1 className="text-2xl">{t('crashTitle')}</h1>
      <p className="mt-2 text-ink-muted">{t('crashBody')}</p>
      <Button className="mt-6" onClick={reset}>
        {t('tryAgain')}
      </Button>
    </div>
  );
}
