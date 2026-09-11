import { defineRouting } from 'next-intl/routing';

import { DEFAULT_LOCALE, LOCALES } from '@/lib/constants';

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  /**
   * English URLs stay unprefixed (`/crackers`), Tamil gets `/ta/crackers`.
   * Most links from this shop are pasted into WhatsApp, where a shorter URL
   * previews better and looks less like spam.
   */
  localePrefix: 'as-needed',
});
