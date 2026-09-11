import mongoose from 'mongoose';

import { loadEnv } from './env';

/**
 * Sets up and verifies Telegram order alerts.
 *
 * Finding the chat id is the only awkward part of Telegram — it is not shown
 * anywhere in the app — so this reads it off the bot's own update feed and
 * prints the line to paste. Run it again once the id is set and it sends a real
 * sample order.
 *
 *   npm run test:telegram
 */
const API = 'https://api.telegram.org/bot';

async function call<T>(token: string, method: string): Promise<T | null> {
  try {
    const response = await fetch(`${API}${token}/${method}`);
    const body = (await response.json()) as { ok: boolean; result?: T; description?: string };
    if (!body.ok) {
      console.error(`  Telegram said: ${body.description ?? 'unknown error'}`);
      return null;
    }
    return body.result ?? null;
  } catch (error) {
    console.error('  Could not reach Telegram:', error instanceof Error ? error.message : error);
    return null;
  }
}

function howToGetToken(): never {
  console.log(`
Telegram is not set up yet. It takes about two minutes:

  1. Open Telegram and search for  @BotFather
  2. Send  /newbot
  3. Give it a name        e.g.  Kavi Thuraiyur Orders
  4. Give it a username    e.g.  kavi_thuraiyur_orders_bot   (must end in "bot")
  5. BotFather replies with a token that looks like
        8123456789:AAH1a2B3c4D5e6F7g8H9i0J1k2L3m4N5o6P

  6. Put it in .env.local:
        TELEGRAM_BOT_TOKEN="the-token-from-botfather"

  7. Open your new bot in Telegram and press START (or send it any message).
     Telegram will not let a bot message you until you have done this once.

  8. Run this again:  npm run test:telegram
`);
  process.exit(1);
}

async function main() {
  loadEnv();

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) howToGetToken();

  // 1 — the token itself.
  const me = await call<{ username: string; first_name: string }>(token, 'getMe');
  if (!me) {
    console.error('\n  That token was rejected. Copy it again from @BotFather.\n');
    process.exit(1);
  }
  console.log(`\n  Bot OK: ${me.first_name} (@${me.username})`);

  const chatId = process.env.TELEGRAM_CHAT_ID;

  // 2 — no chat id yet, so find it.
  if (!chatId) {
    type Update = {
      message?: { chat: { id: number; type: string; title?: string; first_name?: string } };
    };
    const updates = (await call<Update[]>(token, 'getUpdates')) ?? [];

    const chats = new Map<number, string>();
    for (const update of updates) {
      const chat = update.message?.chat;
      if (chat) chats.set(chat.id, chat.title ?? chat.first_name ?? chat.type);
    }

    if (chats.size === 0) {
      console.log(`
  No messages yet, so there is no chat id to read.

  Open @${me.username} in Telegram, press START, then run this again.
`);
      process.exit(1);
    }

    console.log('\n  Found these chats. Add the one you want to .env.local:\n');
    for (const [id, name] of chats) {
      console.log(`        TELEGRAM_CHAT_ID="${id}"        # ${name}`);
    }
    console.log('\n  Then run this again to send a test order.\n');
    process.exit(1);
  }

  // 3 — fully configured, so send a real sample.
  const { connectToDatabase } = await import('../src/lib/db/mongoose');
  const { Settings } = await import('../src/lib/models/Settings');
  const { sendTelegramOrder } = await import('../src/lib/notify/telegram');

  await connectToDatabase();
  const settings = await Settings.findById('settings').lean<{
    shopName?: { en: string };
  } | null>();
  await mongoose.disconnect();

  const sample = {
    orderNumber: 'KTC-TEST-0001',
    itemCount: 6,
    subtotal: 24_000,
    savings: 22_000,
    customer: {
      name: 'Test Customer',
      phone: '9876543210',
      city: 'Chennai',
      address: 'A test address, Thuraiyur',
      notes: 'This is a test alert — no real order was placed.',
    },
    items: [
      { nameEn: 'Kambi Mathappu', nameTa: '', contentEn: '1 packet', quantity: 3, lineTotal: 9_000 },
      { nameEn: 'Kuruvi Vedi', nameTa: '', contentEn: '1 box', quantity: 1, lineTotal: 12_000 },
      { nameEn: 'Lakshmi Cracker', nameTa: '', quantity: 2, lineTotal: 3_000 },
    ],
  };

  console.log(`  Sending a sample order to chat ${chatId}…`);
  const result = await sendTelegramOrder(sample, settings?.shopName?.en ?? 'Kavi Thuraiyur Crackers');

  if (result.sent) {
    console.log('\n  Sent. Check Telegram — you should see the full itemised order.');
    console.log('  Nothing else to switch on; real enquiries will arrive the same way.\n');
    return;
  }

  console.error(`\n  Failed: ${result.reason}`);
  console.error('  A "chat not found" here usually means you have not pressed START on the bot.\n');
  process.exit(1);
}

void main().catch((error: unknown) => {
  console.error('\n  Unexpected error:', error instanceof Error ? error.message : error, '\n');
  process.exit(1);
});
