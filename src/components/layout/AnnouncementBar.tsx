import { Flame } from 'lucide-react';
import { useLocale } from 'next-intl';

import { pickLocalized } from '@/lib/localized';

import type { ShopSettings } from '@/types/catalog';

/** Shop-controlled strip above the header. Hidden entirely when switched off. */
export function AnnouncementBar({ settings }: { settings: ShopSettings }) {
  const locale = useLocale();

  if (!settings.announcementActive) return null;

  const message = pickLocalized(settings.announcement, locale);
  if (!message) return null;

  return (
    <div className="bg-maroon-deep text-maroon-foreground">
      <p className="container-page flex items-center justify-center gap-2 py-2.5 text-center text-sm font-semibold">
        <Flame aria-hidden="true" className="size-4 shrink-0 text-gold" />
        {message}
      </p>
    </div>
  );
}
