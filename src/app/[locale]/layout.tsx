import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { fontVariables } from '@/app/fonts';
import { Providers } from '@/components/layout/Providers';
import { routing } from '@/i18n/routing';
import { pickLocalized } from '@/lib/localized';
import { getSettings } from '@/lib/queries';

import '@/styles/globals.css';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const [settings, t] = await Promise.all([
    getSettings(),
    getTranslations({ locale, namespace: 'meta' }),
  ]);

  const shopName = pickLocalized(settings.shopName, locale);
  const tagline = pickLocalized(settings.tagline, locale) || t('defaultDescription');
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  return {
    metadataBase: siteUrl ? new URL(siteUrl) : undefined,
    title: { default: shopName, template: `%s | ${shopName}` },
    description: tagline,
    applicationName: shopName,
    openGraph: { title: shopName, description: tagline, type: 'website', locale },
    alternates: { languages: { en: '/', ta: '/ta' } },
  };
}

/**
 * The document shell. Deliberately holds no navigation: the shop and the admin
 * panel have entirely different chrome, so each supplies its own in a nested
 * layout.
 */
export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);

  return (
    <html className={fontVariables} lang={locale} suppressHydrationWarning>
      <body className="min-h-dvh">
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
