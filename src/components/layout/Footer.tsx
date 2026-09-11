import { MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { Logo } from '@/components/brand/Logo';
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from '@/components/brand/SocialIcons';
import { pickLocalized } from '@/lib/localized';

import type { ShopSettings } from '@/types/catalog';

export function Footer({ settings }: { settings: ShopSettings }) {
  const locale = useLocale();
  const t = useTranslations('footer');

  const shopName = pickLocalized(settings.shopName, locale);
  const tagline = pickLocalized(settings.tagline, locale);
  const address = pickLocalized(settings.address, locale);
  const hours = pickLocalized(settings.businessHours, locale);

  return (
    <footer className="mt-16 border-t border-border bg-surface-warm">
      <div className="container-page grid gap-10 py-12 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <Logo shopName={shopName} />

          {tagline ? (
            <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-muted">{tagline}</p>
          ) : null}

          <p className="mt-5 inline-flex items-start gap-2 rounded-xl bg-green-subtle px-4 py-3 text-xs font-semibold leading-relaxed text-green">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {t('noticeBadge')}
          </p>

          {settings.instagramUrl || settings.facebookUrl ? (
            <div className="mt-5 flex gap-2">
              {settings.instagramUrl ? (
                <a
                  aria-label="Instagram"
                  className="grid size-10 place-items-center rounded-full bg-surface text-ink-muted shadow-card transition-colors hover:text-maroon"
                  href={settings.instagramUrl}
                  rel="noreferrer noopener"
                  target="_blank"
                >
                  <InstagramIcon className="size-4" />
                </a>
              ) : null}
              {settings.facebookUrl ? (
                <a
                  aria-label="Facebook"
                  className="grid size-10 place-items-center rounded-full bg-surface text-ink-muted shadow-card transition-colors hover:text-maroon"
                  href={settings.facebookUrl}
                  rel="noreferrer noopener"
                  target="_blank"
                >
                  <FacebookIcon className="size-4" />
                </a>
              ) : null}
            </div>
          ) : null}
        </div>

        <div>
          <h2 className="font-display text-base font-bold">{t('reachUs')}</h2>
          <ul className="mt-4 flex flex-col gap-3 text-sm text-ink-muted">
            {address ? (
              <li className="flex gap-2.5">
                <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-maroon" />
                <span className="leading-relaxed">{address}</span>
              </li>
            ) : null}
            {settings.phone ? (
              <li>
                <a
                  className="flex items-center gap-2.5 transition-colors hover:text-maroon"
                  href={`tel:${settings.phone}`}
                >
                  <Phone aria-hidden="true" className="size-4 shrink-0 text-maroon" />
                  {settings.phone}
                </a>
              </li>
            ) : null}
            {settings.whatsappNumber ? (
              <li>
                <a
                  className="flex items-center gap-2.5 transition-colors hover:text-maroon"
                  href={`https://wa.me/${settings.whatsappNumber}`}
                  rel="noreferrer noopener"
                  target="_blank"
                >
                  <WhatsAppIcon className="size-4 shrink-0 text-maroon" />
                  {t('whatsappUs')}
                </a>
              </li>
            ) : null}
            {hours ? <li className="pl-6.5 leading-relaxed">{hours}</li> : null}
            {settings.mapUrl ? (
              <li className="pl-6.5">
                <a
                  className="font-semibold text-maroon hover:underline"
                  href={settings.mapUrl}
                  rel="noreferrer noopener"
                  target="_blank"
                >
                  {t('viewOnMap')}
                </a>
              </li>
            ) : null}
          </ul>
        </div>

      </div>

      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-1.5 py-5 text-xs text-ink-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>{t('copyright', { year: new Date().getFullYear(), shop: shopName })}</p>
          <p>{t('safetyReminder')}</p>
        </div>
      </div>
    </footer>
  );
}
