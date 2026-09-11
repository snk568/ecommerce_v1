import { CheckCircle2, PhoneCall, PackageCheck, Wallet } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { WhatsAppIcon } from '@/components/brand/SocialIcons';
import { Button } from '@/components/ui/Button';
import { Link } from '@/i18n/navigation';
import { connectToDatabase } from '@/lib/db/mongoose';
import { Order } from '@/lib/models/Order';
import { formatINR } from '@/lib/money';
import { buildOrderMessage, buildWhatsAppLink } from '@/lib/notify/whatsapp';
import { getSettings } from '@/lib/queries';

import type { OrderDoc } from '@/lib/models/Order';
import type { Metadata } from 'next';

// Never cached and never indexed: this page shows a customer's own details.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { robots: { index: false, follow: false } };

type Props = {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ t?: string }>;
};

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ orderNumber }, { t: token }, locale] = await Promise.all([
    params,
    searchParams,
    getLocale(),
  ]);

  await connectToDatabase();

  // The token is required. Order numbers are short by design so they can be
  // read aloud, which makes them guessable, and this page shows a name and a
  // mobile number.
  const order = await Order.findOne({ orderNumber })
    .select('+accessToken')
    .lean<OrderDoc | null>();

  if (!order || !token || order.accessToken !== token) notFound();

  const [settings, t] = await Promise.all([getSettings(), getTranslations('order')]);

  /**
   * Has the order already reached the shop's phone by itself?
   *
   * Only the push channels count. Email is always sent and is the durable
   * record, but it can sit unread for hours during a rush — so a shop with no
   * push channel configured still needs the customer to send the message, and
   * the button below is what makes that possible.
   *
   * When Telegram or the WhatsApp Cloud API has delivered it, there is nothing
   * left for the customer to do and asking them to press send is busywork.
   */
  const delivered = order.telegramSent || order.whatsappSent;

  const message = buildOrderMessage(order, settings.shopName.en);
  const whatsappLink =
    !delivered && settings.whatsappNumber
      ? buildWhatsAppLink(settings.whatsappNumber, message)
      : null;

  const firstName = order.customer.name.trim().split(/\s+/)[0] ?? order.customer.name;
  const phone = `+91 ${order.customer.phone}`;

  const steps = [
    { Icon: PackageCheck, text: t('stepConfirm') },
    { Icon: PhoneCall, text: t('stepCall', { phone }) },
    { Icon: Wallet, text: t('stepPay') },
  ];

  return (
    <div className="container-page max-w-2xl py-12">
      <div className="flex flex-col items-center text-center">
        <span className="grid size-16 place-items-center rounded-full bg-green text-green-foreground">
          <CheckCircle2 aria-hidden="true" className="size-8" />
        </span>

        <h1 className="mt-5 text-3xl sm:text-4xl">{t('greetingTitle', { name: firstName })}</h1>

        <p className="mt-3 max-w-lg text-lg leading-relaxed text-ink-muted">
          {delivered ? t('greetingDelivered', { phone }) : t('greetingManual')}
        </p>
      </div>

      <div className="mt-8 rounded-2xl bg-surface p-6 shadow-card">
        <p className="text-sm text-ink-muted">{t('yourReference')}</p>
        <p className="font-sans text-2xl font-extrabold tracking-tight text-maroon">
          {order.orderNumber}
        </p>
        <p className="mt-1 text-xs text-ink-muted">{t('saveReference')}</p>

        <dl className="mt-5 flex flex-col gap-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink-muted">{t('items')}</dt>
            <dd className="font-semibold tabular-nums">{order.itemCount}</dd>
          </div>
          <div className="flex items-baseline justify-between">
            <dt className="font-semibold">{t('total')}</dt>
            <dd className="font-sans text-xl font-extrabold tracking-tight text-maroon tabular-nums">
              {formatINR(order.subtotal)}
            </dd>
          </div>
        </dl>
      </div>

      {/* Only shown while the shop still needs the customer to press send.
          Once the server delivers the order itself this disappears entirely. */}
      {whatsappLink ? (
        <div className="mt-6">
          <Button asChild block size="lg" variant="green">
            <a href={whatsappLink} rel="noreferrer noopener" target="_blank">
              <WhatsAppIcon className="size-5" />
              {t('sendOnWhatsapp')}
            </a>
          </Button>
          <p className="mt-2 text-center text-sm text-ink-muted">{t('whatsappHint')}</p>
        </div>
      ) : null}

      <section className="mt-10">
        <h2 className="text-xl">{t('nextStepsTitle')}</h2>
        <ol className="mt-4 flex flex-col gap-4">
          {steps.map(({ Icon, text }, index) => (
            <li className="flex gap-3.5" key={text}>
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-gold-subtle text-gold-foreground"
              >
                <Icon className="size-4.5" />
              </span>
              <p className="pt-1.5 text-sm leading-relaxed text-ink-muted">
                <span className="sr-only">{index + 1}. </span>
                {text}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10">
        <h2 className="text-xl">{t('yourItems')}</h2>
        <ul className="mt-4 divide-y divide-border rounded-2xl bg-surface-warm px-4">
          {order.items.map((item) => (
            <li className="flex items-start justify-between gap-3 py-3 text-sm" key={item.nameEn}>
              <span>
                {locale === 'ta' ? item.nameTa || item.nameEn : item.nameEn}
                <span className="text-ink-muted"> × {item.quantity}</span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                {formatINR(item.lineTotal)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10 text-center">
        <Button asChild variant="outline">
          {/* The catalogue lives on the home page; `/crackers` is only ever a
              product's own URL, which is what made this a 404. */}
          <Link href="/#catalog">{t('keepShopping')}</Link>
        </Button>
      </div>
    </div>
  );
}
