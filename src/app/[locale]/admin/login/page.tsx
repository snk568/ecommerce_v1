import { getTranslations } from 'next-intl/server';

import { LoginForm } from '@/components/admin/LoginForm';
import { LogoMark } from '@/components/brand/Logo';

import type { Metadata } from 'next';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function LoginPage() {
  const t = await getTranslations('admin');

  return (
    <div className="grid min-h-dvh place-items-center bg-paper px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <LogoMark className="size-12" />
          <h1 className="mt-4 text-2xl">{t('loginTitle')}</h1>
          <p className="mt-1 text-sm text-ink-muted">{t('loginSubtitle')}</p>
        </div>

        <div className="mt-6 rounded-lg border-2 border-ink bg-surface p-6">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
