import { describe, expect, it } from 'vitest';

import { buildTelegramMessage } from './telegram';

import type { NotifiableOrder } from './whatsapp';

function makeOrder(itemCount: number, overrides: Partial<NotifiableOrder> = {}): NotifiableOrder {
  return {
    orderNumber: 'KTC-260912-A7K3',
    itemCount,
    subtotal: 24_000,
    savings: 22_000,
    customer: { name: 'A Customer', phone: '9876543210', city: 'Chennai' },
    items: Array.from({ length: itemCount }, (_, index) => ({
      nameEn: `Deluxe Sparkler Assortment Number ${index + 1}`,
      nameTa: `மத்தாப்பு ${index + 1}`,
      contentEn: '1 box (10 pieces)',
      quantity: 2,
      lineTotal: 12_000,
    })),
    ...overrides,
  };
}

describe('buildTelegramMessage', () => {
  it('leads with the reference so it is scannable in a notification', () => {
    expect(buildTelegramMessage(makeOrder(2))).toContain('KTC-260912-A7K3');
  });

  it('labels each customer detail', () => {
    const message = buildTelegramMessage(makeOrder(2));
    expect(message).toContain('Name: <b>A Customer</b>');
    expect(message).toContain('Phone: <b>+91 9876543210</b>');
    expect(message).toContain('City: <b>Chennai</b>');
  });

  it('omits a label the customer left blank', () => {
    const message = buildTelegramMessage(makeOrder(2));
    expect(message).not.toContain('Email:');
    expect(message).not.toContain('Address:');
  });

  it('carries every line item — the reason for using Telegram over a template', () => {
    const message = buildTelegramMessage(makeOrder(8));
    for (let index = 1; index <= 8; index += 1) {
      expect(message).toContain(`${index}. Deluxe Sparkler Assortment Number ${index}`);
    }
    expect(message).not.toContain('…and');
  });

  it('shows quantity and line total per item', () => {
    expect(buildTelegramMessage(makeOrder(1))).toContain('× 2 — ₹120');
  });

  it('always carries the total', () => {
    expect(buildTelegramMessage(makeOrder(2))).toContain('<b>Total: ₹240</b>');
  });

  it('omits the savings line when there is nothing saved', () => {
    expect(buildTelegramMessage(makeOrder(2, { savings: 0 }))).not.toContain('Saved');
  });

  it('offers a one-tap reply to the customer', () => {
    expect(buildTelegramMessage(makeOrder(2))).toContain(
      '<a href="https://wa.me/919876543210">Reply on WhatsApp</a>'
    );
  });

  it('signs off with the shop name when given one', () => {
    expect(buildTelegramMessage(makeOrder(2), 'Kavi Thuraiyur Crackers')).toContain(
      '<i>Kavi Thuraiyur Crackers</i>'
    );
  });

  describe('untrusted input', () => {
    it('escapes HTML in a customer name, which would otherwise break the message', () => {
      const message = buildTelegramMessage(
        makeOrder(1, { customer: { name: '<b>Bold</b> & Co', phone: '9876543210' } })
      );
      expect(message).toContain('&lt;b&gt;Bold&lt;/b&gt; &amp; Co');
      expect(message).not.toContain('<b>Bold</b>');
    });

    it('escapes HTML in a product name and in notes', () => {
      const order = makeOrder(1, {
        customer: { name: 'A Customer', phone: '9876543210', notes: 'a < b & c > d' },
      });
      order.items[0]!.nameEn = 'Rocket <script>';
      const message = buildTelegramMessage(order);

      expect(message).toContain('Rocket &lt;script&gt;');
      expect(message).toContain('a &lt; b &amp; c &gt; d');
    });
  });

  describe('long orders', () => {
    it('truncates and points at the reference', () => {
      expect(buildTelegramMessage(makeOrder(200))).toMatch(
        /…and \d+ more, see KTC-260912-A7K3/
      );
    });

    it('stays under the 4096-character limit Telegram enforces', () => {
      expect(buildTelegramMessage(makeOrder(200)).length).toBeLessThan(4096);
    });

    it('keeps the total visible even when items are cut', () => {
      expect(buildTelegramMessage(makeOrder(200))).toContain('<b>Total:');
    });
  });
});
