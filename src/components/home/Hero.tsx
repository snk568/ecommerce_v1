import { ArrowRight, BadgeCheck, Flame, ShieldCheck, Sparkles } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { WhatsAppIcon } from '@/components/brand/SocialIcons';
import { Button } from '@/components/ui/Button';
import { pickLocalized } from '@/lib/localized';

import type { ShopSettings } from '@/types/catalog';

/**
 * A deep maroon festive panel — the one place the design raises its voice.
 * Everything below it is quiet cream and white so the catalogue reads calmly.
 */
export function Hero({ settings }: { settings: ShopSettings }) {
  const locale = useLocale();
  const t = useTranslations('home');

  const tagline = pickLocalized(settings.tagline, locale);

  const assurances = [
    { Icon: BadgeCheck, label: t('assuranceFactory') },
    { Icon: ShieldCheck, label: t('assuranceGenuine') },
    { Icon: Sparkles, label: t('assuranceWhatsapp') },
  ];

  return (
    <section className="container-page pt-6 sm:pt-8">
      <div className="relative overflow-hidden rounded-2xl bg-maroon px-6 py-10 text-maroon-foreground sm:px-10 sm:py-14 lg:px-14 lg:py-16">
        {/* Two soft radial glows suggest fireworks without shipping an image. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full opacity-40"
          style={{
            background:
              'radial-gradient(circle, var(--gold) 0%, transparent 62%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-20 size-80 rounded-full opacity-25"
          style={{
            background:
              'radial-gradient(circle, var(--saffron) 0%, transparent 65%)',
          }}
        />

        <div className="relative grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-maroon-deep/70 px-4 py-2 text-xs font-bold uppercase tracking-wider text-gold ring-1 ring-gold/25">
              <Flame aria-hidden="true" className="size-3.5" />
              {t('heroBadge', { year: new Date().getFullYear() })}
            </p>

            <h1 className="mt-5 text-4xl sm:text-5xl lg:text-[3.5rem]">{t('heroTitle')}</h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-maroon-foreground/85 sm:text-lg">
              {tagline || t('heroBody')}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="gold">
                <a href="#catalog">
                  {t('exploreCatalog')}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </a>
              </Button>

              {settings.whatsappNumber ? (
                <Button
                  asChild
                  className="border-maroon-foreground/30 bg-transparent text-maroon-foreground hover:border-gold hover:text-gold"
                  size="lg"
                  variant="outline"
                >
                  <a
                    href={`https://wa.me/${settings.whatsappNumber}`}
                    rel="noreferrer noopener"
                    target="_blank"
                  >
                    <WhatsAppIcon className="size-4" />
                    {t('askOnWhatsapp')}
                  </a>
                </Button>
              ) : null}
            </div>

            <ul className="mt-9 flex flex-wrap gap-x-7 gap-y-3 border-t border-maroon-foreground/15 pt-6">
              {assurances.map(({ Icon, label }) => (
                <li className="flex items-center gap-2 text-sm font-medium" key={label}>
                  <Icon aria-hidden="true" className="size-4 shrink-0 text-gold" />
                  {label}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-maroon-deep/50 p-7 text-center ring-1 ring-gold/20 backdrop-blur-sm">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-gold/15 ring-1 ring-gold/35">
              <Sparkles aria-hidden="true" className="size-6 text-gold" />
            </span>
            <h2 className="mt-4 font-display text-xl font-bold">{t('shopCardTitle')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-maroon-foreground/80">
              {t('shopCardBody')}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
