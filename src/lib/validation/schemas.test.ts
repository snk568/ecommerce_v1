import { describe, expect, it } from 'vitest';

import { phoneSchema, rupeesSchema } from './common';
import { orderInputSchema } from './order.schema';
import { productInputSchema } from './product.schema';
import { deleteImageSchema } from './upload.schema';

const validName = { en: 'Flower Pot Big', ta: 'பெரிய புஸ்வாணம்' };
const categoryId = '507f1f77bcf86cd799439011';

function product(overrides: Record<string, unknown> = {}) {
  return { name: validName, category: categoryId, sellingPrice: 100, ...overrides };
}

describe('phoneSchema', () => {
  it('normalises a +91 prefix away', () => {
    expect(phoneSchema.parse('+919876543210')).toBe('9876543210');
  });

  it('normalises a leading zero away', () => {
    expect(phoneSchema.parse('09876543210')).toBe('9876543210');
  });

  it('accepts the spaces and dashes people actually type', () => {
    expect(phoneSchema.parse('+91 98765-43210')).toBe('9876543210');
  });

  it('rejects a number that does not start 6-9', () => {
    expect(phoneSchema.safeParse('1234567890').success).toBe(false);
  });

  it('rejects the wrong length', () => {
    expect(phoneSchema.safeParse('98765432').success).toBe(false);
  });
});

describe('rupeesSchema', () => {
  it('converts rupees to paise', () => {
    expect(rupeesSchema.parse(250)).toBe(25_000);
    expect(rupeesSchema.parse(99.5)).toBe(9_950);
  });

  it('rejects negatives', () => {
    expect(rupeesSchema.safeParse(-1).success).toBe(false);
  });
});

describe('productInputSchema', () => {
  it('accepts a product with only a selling price', () => {
    const result = productInputSchema.safeParse(product());
    expect(result.success).toBe(true);
    expect(result.success && result.data.factoryPrice).toBeNull();
  });

  it('treats an explicit null factory price the same as an omitted one', () => {
    const omitted = productInputSchema.parse(product());
    const explicit = productInputSchema.parse(product({ factoryPrice: null }));
    expect(explicit.factoryPrice).toBe(omitted.factoryPrice);
  });

  it('accepts a factory price above the selling price', () => {
    const result = productInputSchema.safeParse(product({ factoryPrice: 500 }));
    expect(result.success).toBe(true);
    expect(result.success && result.data.factoryPrice).toBe(50_000);
  });

  it('rejects a factory price below the selling price', () => {
    const result = productInputSchema.safeParse(product({ factoryPrice: 50 }));
    expect(result.success).toBe(false);
    expect(result.success === false && result.error.issues[0]?.message).toBe(
      'factoryBelowSelling'
    );
  });

  it('requires both languages for the name', () => {
    expect(productInputSchema.safeParse(product({ name: { en: 'Only English', ta: '' } })).success).toBe(
      false
    );
  });

  it('rejects more than four images', () => {
    const image = {
      key: 'products/abc.webp',
      url: 'https://cdn.example.com/products/abc.webp',
      width: 800,
      height: 800,
    };
    expect(productInputSchema.safeParse(product({ images: Array(5).fill(image) })).success).toBe(
      false
    );
  });

  it('rejects a discount above 100', () => {
    expect(
      productInputSchema.safeParse(product({ factoryPrice: 500, discountPercent: 120 })).success
    ).toBe(false);
  });
});

describe('orderInputSchema', () => {
  const customer = { name: 'A Customer', phone: '9876543210' };

  it('accepts a minimal valid enquiry', () => {
    const result = orderInputSchema.safeParse({
      items: [{ productId: categoryId, quantity: 2 }],
      customer,
    });
    expect(result.success).toBe(true);
  });

  it('has no price field at all, so a tampered payload cannot set one', () => {
    const result = orderInputSchema.safeParse({
      items: [{ productId: categoryId, quantity: 1, sellingPrice: 1 }],
      customer,
    });

    expect(result.success).toBe(true);
    expect(result.success && result.data.items[0]).not.toHaveProperty('sellingPrice');
  });

  it('rejects an empty list', () => {
    expect(orderInputSchema.safeParse({ items: [], customer }).success).toBe(false);
  });

  it('rejects a zero or negative quantity', () => {
    expect(
      orderInputSchema.safeParse({ items: [{ productId: categoryId, quantity: 0 }], customer })
        .success
    ).toBe(false);
  });

  it('rejects a malformed product id', () => {
    expect(
      orderInputSchema.safeParse({ items: [{ productId: 'nope', quantity: 1 }], customer }).success
    ).toBe(false);
  });

  it('rejects a filled honeypot', () => {
    expect(
      orderInputSchema.safeParse({
        items: [{ productId: categoryId, quantity: 1 }],
        customer,
        website: 'http://spam.example',
      }).success
    ).toBe(false);
  });
});

describe('deleteImageSchema', () => {
  it('accepts a well-formed ImageKit file id', () => {
    expect(deleteImageSchema.safeParse({ fileId: '65b1f0a2c3d4e5f6a7b8c9d0' }).success).toBe(true);
  });

  it('rejects a path rather than an id', () => {
    expect(deleteImageSchema.safeParse({ fileId: 'products/../secret' }).success).toBe(false);
  });

  it('rejects an empty id', () => {
    expect(deleteImageSchema.safeParse({ fileId: '' }).success).toBe(false);
  });
});
