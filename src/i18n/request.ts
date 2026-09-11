import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';

import { SHOP_TIME_ZONE } from '@/lib/constants';

import { routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
    /**
     * Without this, dates are formatted in whatever timezone the server happens
     * to run in — UTC on Vercel — so the admin panel showed enquiries an hour
     * and a half off, on the wrong day.
     */
    timeZone: SHOP_TIME_ZONE,
    formats: {
      dateTime: {
        short: { day: 'numeric', month: 'short', year: 'numeric' },
        withTime: {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: 'numeric',
          minute: 'numeric',
        },
      },
    },
  };
});
