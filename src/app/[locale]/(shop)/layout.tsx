import { getTranslations } from 'next-intl/server';

import { AnnouncementBar } from '@/components/layout/AnnouncementBar';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { SelectionBar } from '@/components/shop/SelectionBar';
import { getSettings } from '@/lib/queries';

import type { ReactNode } from 'react';

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const [settings, t] = await Promise.all([getSettings(), getTranslations('nav')]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-maroon focus:px-5 focus:py-3 focus:font-semibold focus:text-maroon-foreground"
        href="#main"
      >
        {t('skipToContent')}
      </a>

      <AnnouncementBar settings={settings} />
      <Header settings={settings} />

      <main className="flex-1" id="main">
        {children}
      </main>

      <Footer settings={settings} />

      {/* Clears the fixed bar on phones, where it overlaps the end of the page. */}
      <div aria-hidden="true" className="h-24 sm:h-0" />
      <SelectionBar />
    </div>
  );
}
