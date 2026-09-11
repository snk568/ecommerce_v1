import { fail, handler, ok, readJson } from '@/lib/api';
import { ORDER_RATE_LIMIT } from '@/lib/constants';
import { connectToDatabase } from '@/lib/db/mongoose';
import { accessToken, generateOrderNumber } from '@/lib/id';
import { Order } from '@/lib/models/Order';
import { Product } from '@/lib/models/Product';
import { getPriceDisplay } from '@/lib/money';
import { sendOrderEmail } from '@/lib/notify/email';
import { isTelegramConfigured, sendTelegramOrder } from '@/lib/notify/telegram';
import { sendOrderNotification } from '@/lib/notify/whatsapp';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp, hashIp } from '@/lib/request';
import { orderInputSchema } from '@/lib/validation/order.schema';

import type { OrderItem } from '@/lib/models/Order';
import type { ProductDoc } from '@/lib/models/Product';
import type { TelegramResult } from '@/lib/notify/telegram';
import type { WhatsAppResult } from '@/lib/notify/whatsapp';

export const runtime = 'nodejs';

export const POST = handler(async (request: Request) => {
  const ip = getClientIp(request);

  const limit = await checkRateLimit(
    `order:${hashIp(ip)}`,
    ORDER_RATE_LIMIT.max,
    ORDER_RATE_LIMIT.windowSeconds
  );

  if (!limit.allowed) {
    return fail('rateLimited', 429, { retryAfter: limit.retryAfterSeconds });
  }

  const input = orderInputSchema.parse(await readJson(request));

  // Honeypot. A real browser leaves this empty because the field is off-screen.
  if (input.website) return fail('spam', 400);

  await connectToDatabase();

  // Prices are read from the database, never from the request. The browser
  // only ever tells us which product and how many.
  const ids = input.items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: ids }, isActive: true }).lean<ProductDoc[]>();
  const byId = new Map(products.map((product) => [String(product._id), product]));

  const items: OrderItem[] = [];

  for (const line of input.items) {
    const product = byId.get(line.productId);
    // Silently skip anything deleted or hidden since the list was built rather
    // than rejecting the whole enquiry over one stale item.
    if (!product || !product.inStock) continue;

    const display = getPriceDisplay(product);

    items.push({
      product: product._id,
      nameEn: product.name.en,
      nameTa: product.name.ta,
      contentEn: product.content?.en,
      contentTa: product.content?.ta,
      sellingPrice: product.sellingPrice,
      factoryPrice: product.factoryPrice ?? null,
      discountPercent: display.kind === 'discounted' ? display.discountPercent : null,
      quantity: line.quantity,
      lineTotal: product.sellingPrice * line.quantity,
    });
  }

  if (items.length === 0) return fail('emptyCart', 400);

  const subtotal = items.reduce((total, item) => total + item.lineTotal, 0);
  const savings = items.reduce(
    (total, item) =>
      item.factoryPrice && item.factoryPrice > item.sellingPrice
        ? total + (item.factoryPrice - item.sellingPrice) * item.quantity
        : total,
    0
  );

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    accessToken: accessToken(),
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotal,
    savings,
    customer: input.customer,
    locale: input.locale,
    ipHash: hashIp(ip),
  });

  // Notifications must never fail the enquiry: it is already saved and visible
  // in the admin panel. Their outcome is recorded so a silent failure is
  // visible rather than invisible.
  const { settings, siteUrl } = await getNotificationContext();

  const [email, whatsapp, telegram] = await Promise.all([
    sendOrderEmail(
      order,
      settings.adminEmails,
      siteUrl ? `${siteUrl}/admin/orders` : undefined
    ),
    settings.whatsappNumber
      ? sendOrderNotification(order, settings.whatsappNumber, settings.shopName)
      : Promise.resolve<WhatsAppResult>({
          mode: 'deeplink',
          sent: false,
          reason: 'No WhatsApp number set in Settings.',
        }),
    // An optional channel: silent when unconfigured, rather than reporting a
    // failure for something the shop never switched on.
    isTelegramConfigured()
      ? sendTelegramOrder(order, settings.shopName)
      : Promise.resolve<TelegramResult>({ sent: false }),
  ]);

  await Order.updateOne(
    { _id: order._id },
    {
      $set: {
        emailSent: email.sent,
        emailError: email.reason,
        whatsappSent: whatsapp.sent,
        whatsappError: whatsapp.reason,
        telegramSent: telegram.sent,
        telegramError: telegram.reason,
      },
    }
  );

  return ok({ orderNumber: order.orderNumber, token: order.accessToken }, 201);
});

async function getNotificationContext() {
  const { Settings } = await import('@/lib/models/Settings');
  const settings = await Settings.findById('settings').lean<{
    whatsappNumber?: string;
    adminEmails?: string[];
    shopName?: { en: string; ta: string };
  } | null>();

  return {
    settings: {
      whatsappNumber: settings?.whatsappNumber ?? '',
      adminEmails: settings?.adminEmails ?? [],
      shopName: settings?.shopName?.en ?? 'Kavi Thuraiyur Crackers',
    },
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
  };
}
