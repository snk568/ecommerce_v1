import { Resend } from 'resend';

import { formatINR } from '@/lib/money';

import type { NotifiableOrder } from './whatsapp';

let resend: Resend | null = null;

function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  resend ??= new Resend(key);
  return resend;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderRows(order: NotifiableOrder): string {
  return order.items
    .map((item, index) => {
      const content = item.contentEn ? ` <span style="color:#6b6154">(${escapeHtml(item.contentEn)})</span>` : '';
      return `<tr>
        <td style="padding:8px 12px;border-bottom:1px solid #e4dcca;color:#948a7a">${index + 1}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e4dcca">${escapeHtml(item.nameEn)}${content}<br><span style="color:#6b6154;font-size:13px">${escapeHtml(item.nameTa)}</span></td>
        <td style="padding:8px 12px;border-bottom:1px solid #e4dcca;text-align:center">${item.quantity}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e4dcca;text-align:right;white-space:nowrap">${formatINR(item.lineTotal)}</td>
      </tr>`;
    })
    .join('');
}

/**
 * The email is the record of last resort: it is the only copy of an enquiry
 * that survives outside the database, and it is what the shop owner reads on
 * their phone at 11pm during Diwali week. Plain, complete, and scannable beats
 * designed.
 */
function renderHtml(order: NotifiableOrder, adminUrl?: string): string {
  const { customer } = order;

  const detail = [
    ['Name', customer.name],
    ['Phone', `+91 ${customer.phone}`],
    ['Email', customer.email],
    ['City', customer.city],
    ['Address', customer.address],
    ['Notes', customer.notes],
  ]
    .filter((entry): entry is [string, string] => Boolean(entry[1]))
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#6b6154;vertical-align:top">${label}</td><td style="padding:4px 0">${escapeHtml(value)}</td></tr>`
    )
    .join('');

  return `<!doctype html>
<html><body style="margin:0;background:#fcf9f2;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#17120e">
  <div style="max-width:640px;margin:0 auto;padding:24px 16px">
    <div style="background:#d22b27;color:#fff;padding:16px 20px;border-radius:8px 8px 0 0">
      <div style="font-size:13px;opacity:.85">New enquiry</div>
      <div style="font-size:24px;font-weight:700;letter-spacing:-.01em">${order.orderNumber}</div>
    </div>
    <div style="background:#fff;border:1px solid #e4dcca;border-top:0;padding:20px;border-radius:0 0 8px 8px">
      <h2 style="margin:0 0 12px;font-size:16px">Customer</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px">${detail}</table>

      <h2 style="margin:24px 0 12px;font-size:16px">Items (${order.itemCount})</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        <thead><tr style="text-align:left;color:#6b6154;font-size:12px">
          <th style="padding:0 12px 6px 0">#</th><th style="padding:0 12px 6px">Item</th>
          <th style="padding:0 12px 6px;text-align:center">Qty</th><th style="padding:0 0 6px;text-align:right">Total</th>
        </tr></thead>
        <tbody>${renderRows(order)}</tbody>
      </table>

      <div style="margin-top:16px;padding-top:16px;border-top:2px solid #17120e;display:flex;justify-content:space-between">
        <strong style="font-size:18px">Total</strong>
        <strong style="font-size:18px">${formatINR(order.subtotal)}</strong>
      </div>
      ${order.savings > 0 ? `<div style="text-align:right;color:#0c6b57;font-size:14px;margin-top:4px">Customer saved ${formatINR(order.savings)}</div>` : ''}

      <div style="margin-top:24px">
        <a href="https://wa.me/91${customer.phone}" style="display:inline-block;background:#0c6b57;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600">Reply on WhatsApp</a>
        ${adminUrl ? `<a href="${adminUrl}" style="display:inline-block;margin-left:8px;padding:10px 18px;border:1px solid #cfc3a8;border-radius:6px;text-decoration:none;color:#17120e;font-weight:600">Open in admin</a>` : ''}
      </div>
    </div>
    <p style="color:#948a7a;font-size:12px;text-align:center;margin-top:16px">
      Kavi Thuraiyur Crackers &mdash; this is an enquiry, no payment has been taken.
    </p>
  </div>
</body></html>`;
}

function renderText(order: NotifiableOrder): string {
  const lines = order.items.map(
    (item, index) =>
      `${index + 1}. ${item.nameEn} x ${item.quantity} - ${formatINR(item.lineTotal)}`
  );

  return [
    `New enquiry ${order.orderNumber}`,
    '',
    `Name:  ${order.customer.name}`,
    `Phone: +91 ${order.customer.phone}`,
    order.customer.email ? `Email: ${order.customer.email}` : '',
    order.customer.city ? `City:  ${order.customer.city}` : '',
    order.customer.address ? `Address: ${order.customer.address}` : '',
    order.customer.notes ? `Notes: ${order.customer.notes}` : '',
    '',
    `Items (${order.itemCount}):`,
    ...lines,
    '',
    `Total: ${formatINR(order.subtotal)}`,
  ]
    .filter((line) => line !== '')
    .join('\n');
}

export type EmailResult = {
  sent: boolean;
  /** Short, human-readable cause, stored on the order and shown in the panel. */
  reason?: string;
};

/**
 * `Name <address@example.com>` or a bare address. Resend rejects anything else
 * with a 422, and the most common mistake is losing the angle brackets while
 * editing `.env` by hand — which produces a sender that looks right in a text
 * editor and is invalid to a mail server.
 */
const FROM_FORMAT = /^(?:[^<>]*<\s*[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+\s*>|[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+)$/;

/** Senders that can never be verified, so Resend will always refuse them. */
const UNVERIFIABLE_SENDERS = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com'];

function checkSender(from: string): string | undefined {
  if (!FROM_FORMAT.test(from.trim())) {
    return 'RESEND_FROM is not a valid address. Use: Shop Name <orders@yourdomain.com>';
  }

  const domain = from.split('@').pop()?.replace(/>\s*$/, '').trim().toLowerCase();
  if (domain && UNVERIFIABLE_SENDERS.includes(domain)) {
    return `Cannot send from ${domain}. Use a domain you have verified in Resend, or onboarding@resend.dev to test.`;
  }

  return undefined;
}

/**
 * Never throws. A failed email must not fail the enquiry — the order is already
 * saved and visible in the admin panel.
 *
 * Every failure path returns a reason rather than a bare false. The panel shows
 * it, because "email notification failed" with no cause leaves the shop owner
 * with nothing to act on.
 */
export async function sendOrderEmail(
  order: NotifiableOrder,
  recipients: string[],
  adminUrl?: string
): Promise<EmailResult> {
  const from = process.env.RESEND_FROM;

  if (!process.env.RESEND_API_KEY) {
    return { sent: false, reason: 'RESEND_API_KEY is not set.' };
  }
  if (!from) {
    return { sent: false, reason: 'RESEND_FROM is not set.' };
  }
  if (recipients.length === 0) {
    return { sent: false, reason: 'No notification emails set in Settings.' };
  }

  // Caught here rather than at the API, so the message names the actual mistake.
  const senderProblem = checkSender(from);
  if (senderProblem) {
    console.error('[email] %s', senderProblem);
    return { sent: false, reason: senderProblem };
  }

  try {
    const { error } = await getResend()!.emails.send({
      from,
      to: recipients,
      replyTo: order.customer.email,
      subject: `New enquiry ${order.orderNumber} - ${order.customer.name} (${order.itemCount} items)`,
      html: renderHtml(order, adminUrl),
      text: renderText(order),
    });

    if (error) {
      console.error('[email] Resend rejected the message', error);
      return { sent: false, reason: error.message || 'Resend rejected the message.' };
    }

    return { sent: true };
  } catch (error) {
    console.error('[email] send failed', error);
    return {
      sent: false,
      reason: error instanceof Error ? error.message : 'Could not reach Resend.',
    };
  }
}
