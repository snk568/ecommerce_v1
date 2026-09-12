import { formatINR } from '@/lib/money';

export type NotifiableItem = {
  nameEn: string;
  nameTa: string;
  contentEn?: string;
  quantity: number;
  lineTotal: number;
};

export type NotifiableOrder = {
  orderNumber: string;
  items: NotifiableItem[];
  itemCount: number;
  subtotal: number;
  savings: number;
  customer: {
    name: string;
    phone: string;
    email?: string;
    city?: string;
    address?: string;
    notes?: string;
  };
};

/**
 * WhatsApp truncates very long prefilled messages, and some Android browsers
 * refuse to open the intent at all past a few thousand characters. A thirty
 * item cart comfortably exceeds that, so the message carries as many lines as
 * fit and points at the order number for the rest — which the shop owner can
 * open in the admin panel.
 */
const MAX_MESSAGE_CHARS = 1800;

function formatLine(index: number, item: NotifiableItem): string {
  const content = item.contentEn ? ` (${item.contentEn})` : '';
  return `${index}. ${item.nameEn}${content} x ${item.quantity} - ${formatINR(item.lineTotal)}`;
}

/**
 * Builds the message body. Kept pure and free of environment access so the
 * truncation behaviour can be tested directly.
 */
export function buildOrderMessage(order: NotifiableOrder, shopName?: string): string {
  const { customer } = order;

  /** Labelled so a phone number is never mistaken for a postcode at a glance. */
  const detail = (label: string, value?: string) => (value ? `${label}: ${value}` : undefined);

  // Only `undefined` is dropped. Filtering on truthiness would also strip the
  // empty strings that separate the sections, leaving one unreadable block.
  const header = [
    `*New enquiry - ${order.orderNumber}*`,
    '',
    '*Customer*',
    detail('Name', customer.name),
    detail('Phone', `+91 ${customer.phone}`),
    detail('Email', customer.email),
    detail('City', customer.city),
    detail('Address', customer.address),
    detail('Note', customer.notes),
    '',
    `*Items (${order.itemCount})*`,
  ]
    .filter((part) => part !== undefined)
    .join('\n');

  const footer = [
    '',
    `*Total: ${formatINR(order.subtotal)}*`,
    order.savings > 0 ? `Saved ${formatINR(order.savings)}` : undefined,
    shopName ? '' : undefined,
    shopName ? `— ${shopName}` : undefined,
  ]
    .filter((part) => part !== undefined)
    .join('\n');

  const lines: string[] = [];
  let used = header.length + footer.length;

  for (const [index, item] of order.items.entries()) {
    const line = formatLine(index + 1, item);
    const remaining = order.items.length - index;

    // Reserve room for the "and N more" tail before committing to this line.
    const tail = remaining > 1 ? `\n...and ${remaining - 1} more, see ${order.orderNumber}` : '';

    if (used + line.length + 1 + tail.length > MAX_MESSAGE_CHARS) {
      lines.push(`...and ${remaining} more, see ${order.orderNumber}`);
      break;
    }

    lines.push(line);
    used += line.length + 1;
  }

  return [header, lines.join('\n'), footer].join('\n');
}

/**
 * The language a template is published under is part of its identity. Picking
 * "English (US)" in WhatsApp Manager gives `en_US`, plain "English" gives `en`,
 * and sending the wrong one fails with "template name does not exist" — an
 * error that never mentions language, which makes it a miserable thing to
 * debug. Configurable, defaulting to the option Meta's picker offers first.
 */
export function templateLanguage(): string {
  return process.env.WHATSAPP_TEMPLATE_LANGUAGE?.trim() || 'en_US';
}

/**
 * The exact request body sent to Meta. Shared with `npm run test:whatsapp` so
 * the check proves the real thing rather than an approximation of it.
 */
export function buildTemplatePayload(to: string, templateName: string, values: string[]) {
  return {
    messaging_product: 'whatsapp',
    to: to.replace(/\D/g, ''),
    type: 'template',
    template: {
      name: templateName,
      language: { code: templateLanguage() },
      components: values.length
        ? [{ type: 'body', parameters: values.map((text) => ({ type: 'text', text })) }]
        : [],
    },
  };
}

/** `wa.me` deep link. The number must be digits only, country code included. */
export function buildWhatsAppLink(whatsappNumber: string, message: string): string {
  const digits = whatsappNumber.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * Sends the enquiry to the shop's WhatsApp.
 *
 * Two modes, chosen by `WHATSAPP_MODE`:
 *
 * - `deeplink` (default) returns a `wa.me` link for the customer to tap. No
 *   Meta account, no approval, no per-message cost, and it works the day the
 *   site goes live.
 * - `cloud-api` posts a template message from the server with no customer
 *   action. Requires Meta Business verification and an approved template, so it
 *   is opt-in rather than the default.
 *
 * Both return the same shape, so switching is an environment change.
 */
export type WhatsAppResult = {
  mode: 'deeplink' | 'cloud-api';
  /** Present in deeplink mode: the link the confirmation page should open. */
  link?: string;
  /** True only when the server actually delivered the message. */
  sent: boolean;
  /** Why an automatic send did not happen, shown in the admin panel. */
  reason?: string;
};

export async function sendOrderNotification(
  order: NotifiableOrder,
  whatsappNumber: string,
  shopName?: string
): Promise<WhatsAppResult> {
  const message = buildOrderMessage(order, shopName);
  const mode = process.env.WHATSAPP_MODE === 'cloud-api' ? 'cloud-api' : 'deeplink';

  if (mode === 'deeplink') {
    return { mode, link: buildWhatsAppLink(whatsappNumber, message), sent: false };
  }

  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const template = process.env.WHATSAPP_TEMPLATE_NAME;

  if (!token || !phoneNumberId || !template) {
    // Misconfigured Cloud API must never lose an enquiry: fall back to the link.
    return {
      mode: 'deeplink',
      link: buildWhatsAppLink(whatsappNumber, message),
      sent: false,
      reason:
        'WHATSAPP_MODE is cloud-api but WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_TEMPLATE_NAME is missing.',
    };
  }

  try {
    const response = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      // Shared with `npm run test:whatsapp`, so the check exercises the exact
      // request a real order makes — including the template language, which
      // must match the one the template was published under.
      body: JSON.stringify(
        buildTemplatePayload(whatsappNumber, template, [
          order.orderNumber,
          order.customer.name,
          `+91 ${order.customer.phone}`,
          String(order.itemCount),
          formatINR(order.subtotal),
        ])
      ),
    });

    if (!response.ok) {
      // Meta explains refusals precisely, but only inside the body. Losing that
      // detail leaves "responded 404" in the log, which says nothing about
      // whether the template is unapproved, misnamed or in another language.
      const body = (await response.json().catch(() => null)) as {
        error?: { message?: string; code?: number; error_user_title?: string };
      } | null;

      const detail =
        body?.error?.error_user_title ?? body?.error?.message ?? `HTTP ${response.status}`;

      throw new Error(
        body?.error?.code === 132001
          ? `${detail} — the template is either not APPROVED yet or not published in ${templateLanguage()}.`
          : detail
      );
    }

    return { mode: 'cloud-api', sent: true };
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'WhatsApp send failed.';
    console.error('[whatsapp] cloud-api send failed: %s', reason);

    // The enquiry is already saved; the customer still gets a link to send it
    // by hand rather than the order silently going nowhere.
    return {
      mode: 'deeplink',
      link: buildWhatsAppLink(whatsappNumber, message),
      sent: false,
      reason,
    };
  }
}
