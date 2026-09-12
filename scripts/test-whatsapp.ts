import mongoose from 'mongoose';

import { loadEnv } from './env';

/**
 * Proves a WhatsApp Cloud API setup works, on its own, before it is trusted
 * with real orders.
 *
 * Meta's refusals are precise but well hidden — they arrive as a numeric code
 * inside a nested JSON body, and the commonest one ("template name does not
 * exist") is actually about the language code, which it never mentions. This
 * sends the exact payload the site sends and translates whatever comes back.
 *
 *   npm run test:whatsapp              # sends your real template
 *   npm run test:whatsapp hello_world  # sends Meta's sample, zero parameters
 */

/** Meta error codes worth explaining rather than printing raw. */
const HINTS: Record<number, string> = {
  100: 'Usually a wrong Phone number ID, or a template parameter count that does not match the template body.',
  131009: 'The recipient number is not in the allowed list. With Meta\'s free test number you must add it under "Recipient phone number" and confirm the OTP.',
  131026: 'The recipient does not have WhatsApp, or the number is malformed. It must be digits only with the country code, e.g. 919876543210.',
  131030:
    'The recipient is not on the test number\'s allowed list. Meta\'s free test sender may only message numbers you have added: App dashboard → WhatsApp → API Setup → "To" → Manage phone number list → add it and confirm the OTP.',
  131047: 'Outside the 24-hour window — expected, and exactly why a template is required for business-initiated messages.',
  132000: 'The number of parameters you sent does not match the number of {{n}} placeholders in the template body.',
  132001:
    'Either the template is not APPROVED yet, or the language does not match. Meta returns the same code for both — set WHATSAPP_BUSINESS_ACCOUNT_ID and this script will tell you which.',
  132005: 'The template is not approved yet, or was rejected. Check its status in WhatsApp Manager.',
  132012: 'A parameter contains something the template forbids — most often a newline. Template parameters cannot span lines.',
  190: 'The access token is invalid or has expired. The one on the API Setup page lasts 24 hours; generate a permanent System User token.',
  200: 'The token lacks permission. A System User token needs whatsapp_business_messaging and whatsapp_business_management.',
  368: 'The sending number is temporarily blocked by Meta for policy reasons.',
};

async function main() {
  loadEnv();

  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const templateName = process.argv[2] ?? process.env.WHATSAPP_TEMPLATE_NAME;

  const missing = [
    !token && 'WHATSAPP_TOKEN',
    !phoneNumberId && 'WHATSAPP_PHONE_NUMBER_ID',
    !templateName && 'WHATSAPP_TEMPLATE_NAME',
  ].filter(Boolean);

  if (missing.length > 0) {
    console.error(`\nNot configured yet — missing: ${missing.join(', ')}`);
    console.error('See docs/SETUP.md, Step 5, Mode B.\n');
    process.exit(1);
  }

  // The recipient is whatever the shop has saved, so this checks that too.
  const { connectToDatabase } = await import('../src/lib/db/mongoose');
  const { Settings } = await import('../src/lib/models/Settings');
  const { buildTemplatePayload, templateLanguage } = await import('../src/lib/notify/whatsapp');

  await connectToDatabase();
  const settings = await Settings.findById('settings').lean<{ whatsappNumber?: string } | null>();
  await mongoose.disconnect();

  const recipient = settings?.whatsappNumber;
  if (!recipient) {
    console.error('\nNo WhatsApp number saved in Admin → Settings. Nothing to send to.\n');
    process.exit(1);
  }

  // hello_world is Meta's zero-parameter sample; anything else gets the five
  // values the order alert uses.
  const values =
    templateName === 'hello_world'
      ? []
      : ['KTC-TEST-0001', 'Test Customer', '+91 9876543210', '3', '₹450'];

  // Meta returns the same 132001 for "not approved yet" and "wrong language",
  // which is impossible to tell apart from the error alone. When the account id
  // is known, look the template up and say which it actually is.
  const wabaId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
  if (wabaId && templateName !== 'hello_world') {
    const lookup = await fetch(
      `https://graph.facebook.com/v21.0/${wabaId}/message_templates?name=${templateName}&access_token=${token}`
    );
    const found = (await lookup.json().catch(() => null)) as {
      data?: Array<{ name: string; language: string; status: string; rejected_reason?: string }>;
    } | null;

    const matches = found?.data ?? [];

    if (matches.length === 0) {
      console.error(`\n  No template called "${templateName}" exists on this account.`);
      console.error('  Check the name, or create it — see docs/SETUP.md, Step 6.\n');
      process.exit(1);
    }

    const wanted = matches.find((t) => t.language === templateLanguage());
    if (!wanted) {
      console.error(`\n  "${templateName}" exists, but not in ${templateLanguage()}.`);
      console.error(`  It is published as: ${matches.map((t) => t.language).join(', ')}`);
      console.error('  Set WHATSAPP_TEMPLATE_LANGUAGE to one of those.\n');
      process.exit(1);
    }

    if (wanted.status !== 'APPROVED') {
      console.error(`\n  "${templateName}" is ${wanted.status}, and only an APPROVED template can be sent.`);
      if (wanted.rejected_reason && wanted.rejected_reason !== 'NONE') {
        console.error(`  Rejected because: ${wanted.rejected_reason}`);
      } else {
        console.error('  Approval usually takes an hour or two. Try again later.');
      }
      console.error('\n  Meanwhile:  npm run test:whatsapp hello_world\n');
      process.exit(1);
    }

    console.log(`\n  Template "${templateName}" is APPROVED in ${wanted.language}.`);
  }

  console.log('\nSending a test message');
  console.log(`  template  : ${templateName} (${templateLanguage()})`);
  console.log(`  parameters: ${values.length}`);
  console.log(`  to        : ${recipient}`);
  console.log(`  from id   : ${phoneNumberId}\n`);

  const response = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(buildTemplatePayload(recipient, templateName as string, values)),
  });

  const body = (await response.json().catch(() => null)) as {
    messages?: Array<{ id: string }>;
    error?: { message?: string; code?: number; error_data?: { details?: string } };
  } | null;

  if (response.ok) {
    console.log('Sent. Check the WhatsApp on that number.');
    console.log(`  message id: ${body?.messages?.[0]?.id ?? 'unknown'}\n`);
    console.log('Switch it on for real orders with:  WHATSAPP_MODE="cloud-api"\n');
    return;
  }

  const error = body?.error;
  console.error(`Rejected (HTTP ${response.status})`);
  console.error(`  code   : ${error?.code ?? 'unknown'}`);
  console.error(`  message: ${error?.message ?? 'no message'}`);
  if (error?.error_data?.details) console.error(`  details: ${error.error_data.details}`);

  const hint = error?.code !== undefined ? HINTS[error.code] : undefined;
  if (hint) console.error(`\n  What that usually means:\n  ${hint}`);

  console.error('');
  process.exit(1);
}

void main().catch((error: unknown) => {
  console.error('\nCould not reach Meta:', error instanceof Error ? error.message : error, '\n');
  process.exit(1);
});
