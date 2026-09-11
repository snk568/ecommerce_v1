import { describe, expect, it } from 'vitest';

import { buildOrderMessage, buildWhatsAppLink } from './whatsapp';

import type { NotifiableOrder } from './whatsapp';

function makeOrder(itemCount: number): NotifiableOrder {
  const items = Array.from({ length: itemCount }, (_, index) => ({
    nameEn: `Deluxe Sparkler Assortment Number ${index + 1}`,
    nameTa: `மத்தாப்பு ${index + 1}`,
    contentEn: '1 box (10 pieces)',
    quantity: 2,
    lineTotal: 24_000,
  }));

  return {
    orderNumber: 'KTC-260911-A7K3',
    items,
    itemCount: itemCount * 2,
    subtotal: itemCount * 24_000,
    savings: itemCount * 6_000,
    customer: { name: 'A Customer', phone: '9876543210', city: 'Thuraiyur' },
  };
}

describe('buildOrderMessage', () => {
  it('leads with the order number so the shop can look it up', () => {
    expect(buildOrderMessage(makeOrder(2))).toContain('KTC-260911-A7K3');
  });

  it('labels each customer detail', () => {
    const message = buildOrderMessage(makeOrder(2));
    expect(message).toContain('Name: A Customer');
    expect(message).toContain('Phone: +91 9876543210');
    expect(message).toContain('City: Thuraiyur');
  });

  it('omits a label for a detail the customer left blank', () => {
    const message = buildOrderMessage(makeOrder(2));
    expect(message).not.toContain('Email:');
    expect(message).not.toContain('Address:');
  });

  it('signs off with the shop name rather than a bare URL', () => {
    expect(buildOrderMessage(makeOrder(2), 'Kavi Thuraiyur Crackers')).toContain(
      '— Kavi Thuraiyur Crackers'
    );
  });

  it('leaves the sign-off out when no shop name is known', () => {
    expect(buildOrderMessage(makeOrder(2))).not.toContain('—');
  });

  it('lists every item for a short order', () => {
    const message = buildOrderMessage(makeOrder(3));
    expect(message).toContain('1. Deluxe Sparkler Assortment Number 1');
    expect(message).toContain('3. Deluxe Sparkler Assortment Number 3');
    expect(message).not.toContain('and');
  });

  it('always carries the total', () => {
    expect(buildOrderMessage(makeOrder(2))).toContain('*Total: ₹480*');
  });

  it('separates the sections with blank lines so it is readable on a phone', () => {
    const message = buildOrderMessage(makeOrder(2));
    expect(message).toContain('*New enquiry - KTC-260911-A7K3*\n\n*Customer*');
    expect(message).toContain('\n\n*Total:');
  });

  it('truncates a long cart and points at the order number', () => {
    const message = buildOrderMessage(makeOrder(60));
    expect(message).toMatch(/\.\.\.and \d+ more, see KTC-260911-A7K3/);
  });

  it('stays inside the length WhatsApp will actually open', () => {
    // Android browsers refuse the intent past a few thousand characters, so a
    // 60-item cart must not produce a link that silently does nothing.
    expect(buildOrderMessage(makeOrder(60)).length).toBeLessThan(2_000);
  });

  it('keeps the total visible even when items are truncated', () => {
    const message = buildOrderMessage(makeOrder(60));
    expect(message).toContain('*Total:');
  });

  it('omits the savings line when there is nothing to save', () => {
    const order = { ...makeOrder(2), savings: 0 };
    expect(buildOrderMessage(order)).not.toContain('Saved');
  });
});

describe('buildWhatsAppLink', () => {
  it('strips formatting from the number', () => {
    expect(buildWhatsAppLink('+91 98765 43210', 'hi')).toBe('https://wa.me/919876543210?text=hi');
  });

  it('percent-encodes the message', () => {
    expect(buildWhatsAppLink('919876543210', 'a b&c')).toContain('text=a%20b%26c');
  });
});
