import { formatINR } from '@/lib/money';

import type { NotifiableOrder } from './whatsapp';

export type TelegramResult = {
  sent: boolean;
  /** Why it did not go out, stored on the order and shown in the panel. */
  reason?: string;
};

/**
 * Telegram caps a message at 4096 characters. Generous next to WhatsApp, but a
 * hundred-line order would still be refused outright, so long lists are trimmed
 * and point at the reference number.
 */
const MAX_MESSAGE_CHARS = 3800;

/** Names and notes are customer input, so they cannot go into HTML raw. */
function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function line(index: number, item: NotifiableOrder['items'][number]): string {
  const content = item.contentEn ? ` (${escapeHtml(item.contentEn)})` : '';
  return `${index}. ${escapeHtml(item.nameEn)}${content} × ${item.quantity} — ${formatINR(item.lineTotal)}`;
}

/**
 * Builds the alert.
 *
 * Unlike a WhatsApp template, this has no placeholder rules and no ban on line
 * breaks, so the shop owner gets the **whole order** — every item, quantity and
 * line total — rather than a five-field summary they then have to go and look
 * up.
 *
 * Pure, so the truncation and escaping are testable without a bot token.
 */
export function buildTelegramMessage(order: NotifiableOrder, shopName?: string): string {
  const { customer } = order;

  const detail = (label: string, value?: string) =>
    value ? `${label}: <b>${escapeHtml(value)}</b>` : undefined;

  const header = [
    `🎆 <b>New enquiry — ${escapeHtml(order.orderNumber)}</b>`,
    '',
    '<b>Customer</b>',
    detail('Name', customer.name),
    detail('Phone', `+91 ${customer.phone}`),
    detail('Email', customer.email),
    detail('City', customer.city),
    detail('Address', customer.address),
    detail('Note', customer.notes),
    '',
    `<b>Items (${order.itemCount})</b>`,
  ]
    .filter((part) => part !== undefined)
    .join('\n');

  const footer = [
    '',
    `<b>Total: ${formatINR(order.subtotal)}</b>`,
    order.savings > 0 ? `Saved ${formatINR(order.savings)}` : undefined,
    '',
    // One tap to reply, rather than copying the number out by hand.
    `<a href="https://wa.me/91${customer.phone}">Reply on WhatsApp</a>`,
    shopName ? `\n<i>${escapeHtml(shopName)}</i>` : undefined,
  ]
    .filter((part) => part !== undefined)
    .join('\n');

  const lines: string[] = [];
  let used = header.length + footer.length;

  for (const [index, item] of order.items.entries()) {
    const rendered = line(index + 1, item);
    const remaining = order.items.length - index;
    const tail = remaining > 1 ? `\n…and ${remaining - 1} more, see ${order.orderNumber}` : '';

    if (used + rendered.length + 1 + tail.length > MAX_MESSAGE_CHARS) {
      lines.push(`…and ${remaining} more, see ${order.orderNumber}`);
      break;
    }

    lines.push(rendered);
    used += rendered.length + 1;
  }

  return [header, lines.join('\n'), footer].join('\n');
}

export function isTelegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
}

/**
 * Sends the alert. Never throws — the enquiry is already saved, and a failed
 * notification must not fail the order. The reason is returned so the admin
 * panel can show it instead of a bare "failed".
 */
export async function sendTelegramOrder(
  order: NotifiableOrder,
  shopName?: string
): Promise<TelegramResult> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return { sent: false, reason: 'TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not set.' };
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: buildTelegramMessage(order, shopName),
        parse_mode: 'HTML',
        // Otherwise the wa.me link renders a large preview card that pushes the
        // order off the screen.
        disable_web_page_preview: true,
      }),
    });

    const body = (await response.json().catch(() => null)) as {
      ok?: boolean;
      description?: string;
    } | null;

    if (!response.ok || !body?.ok) {
      const reason = body?.description ?? `Telegram responded ${response.status}`;
      console.error('[telegram] send failed: %s', reason);
      return { sent: false, reason };
    }

    return { sent: true };
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Could not reach Telegram.';
    console.error('[telegram] send failed: %s', reason);
    return { sent: false, reason };
  }
}
