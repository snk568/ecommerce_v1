import { DEFAULT_LOCALE } from '@/lib/constants';

import type { Localized } from '@/lib/db/types';

/**
 * Picks the right language out of a stored bilingual value.
 *
 * Falls back to English if a Tamil string is somehow blank, because an empty
 * product name is worse than one in the wrong language.
 */
export function pickLocalized(value: Localized | null | undefined, locale: string): string {
  if (!value) return '';
  const preferred = locale === 'ta' ? value.ta : value.en;
  return preferred?.trim() || value[DEFAULT_LOCALE] || '';
}
