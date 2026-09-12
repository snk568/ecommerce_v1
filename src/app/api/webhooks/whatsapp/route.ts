import { createHmac, timingSafeEqual } from 'node:crypto';

import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

/**
 * Meta's webhook for the WhatsApp Cloud API.
 *
 * Only needed to *receive* messages. This shop sends alerts to itself, which
 * needs nothing but a token and a phone number ID — so the endpoint exists to
 * satisfy Meta's Configuration form and to give inbound replies somewhere to
 * land, not because the ordering flow depends on it.
 */

/** Meta signs every delivery; without checking it, anyone could post here. */
function hasValidSignature(rawBody: string, header: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;

  // Unset means the shop has not configured signing. Log and accept rather than
  // reject, since a rejected delivery makes Meta retry and eventually disable
  // the webhook — a confusing failure for something purely informational.
  if (!secret) {
    console.warn('[whatsapp-webhook] WHATSAPP_APP_SECRET not set; payload not verified');
    return true;
  }

  if (!header?.startsWith('sha256=')) return false;

  const expected = createHmac('sha256', secret).update(rawBody).digest();
  const received = Buffer.from(header.slice('sha256='.length), 'hex');

  // Lengths must match before timingSafeEqual, which throws otherwise.
  return expected.length === received.length && timingSafeEqual(expected, received);
}

/**
 * The one-time handshake. Meta calls this with the verify token you typed into
 * its form; echo the challenge back as plain text and the webhook is saved.
 */
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;

  const mode = params.get('hub.mode');
  const token = params.get('hub.verify_token');
  const challenge = params.get('hub.challenge');

  const expected = process.env.WHATSAPP_VERIFY_TOKEN;

  if (!expected) {
    console.error('[whatsapp-webhook] WHATSAPP_VERIFY_TOKEN is not set');
    return new NextResponse('Not configured', { status: 500 });
  }

  if (mode === 'subscribe' && token === expected && challenge) {
    // Must be the bare challenge, as text. JSON fails the handshake.
    return new NextResponse(challenge, {
      status: 200,
      headers: { 'Content-Type': 'text/plain' },
    });
  }

  return new NextResponse('Forbidden', { status: 403 });
}

type WebhookPayload = {
  entry?: Array<{
    changes?: Array<{
      value?: {
        messages?: Array<{ from?: string; type?: string; text?: { body?: string } }>;
        statuses?: Array<{ status?: string }>;
      };
    }>;
  }>;
};

/**
 * Inbound deliveries. Always answers 200 quickly — Meta retries anything else
 * and disables a webhook that keeps failing, so nothing in here is allowed to
 * throw or to block on slow work.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();

  if (!hasValidSignature(rawBody, request.headers.get('x-hub-signature-256'))) {
    console.error('[whatsapp-webhook] rejected a delivery with a bad signature');
    return new NextResponse('Forbidden', { status: 403 });
  }

  try {
    const payload = JSON.parse(rawBody) as WebhookPayload;

    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        for (const message of change.value?.messages ?? []) {
          // Replies are logged, not acted on. The shop answers from its own
          // phone; this is here so an inbound message is never silently lost.
          console.warn(
            '[whatsapp-webhook] message from %s: %s',
            message.from ?? 'unknown',
            message.text?.body ?? `(${message.type ?? 'non-text'})`
          );
        }
      }
    }
  } catch {
    // A malformed body is Meta's problem, not a reason to make it retry.
    console.error('[whatsapp-webhook] could not parse a delivery');
  }

  return NextResponse.json({ received: true });
}
