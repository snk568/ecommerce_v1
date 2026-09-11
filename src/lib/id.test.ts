import { describe, expect, it } from 'vitest';

import { accessToken, generateOrderNumber, objectId } from './id';

describe('generateOrderNumber', () => {
  it('encodes the date the shop owner will be reading it on', () => {
    expect(generateOrderNumber(new Date('2026-09-11T10:00:00Z'))).toMatch(/^KTC-260911-/);
  });

  it('pads single-digit months and days', () => {
    expect(generateOrderNumber(new Date('2026-01-05T10:00:00Z'))).toMatch(/^KTC-260105-/);
  });

  it('avoids characters that sound or look alike over a phone call', () => {
    for (let i = 0; i < 200; i += 1) {
      const suffix = generateOrderNumber().split('-')[2] ?? '';
      expect(suffix).toHaveLength(4);
      expect(suffix).not.toMatch(/[O0I1]/);
    }
  });

  it('does not repeat within a batch', () => {
    const numbers = new Set(Array.from({ length: 500 }, () => generateOrderNumber()));
    expect(numbers.size).toBeGreaterThan(495);
  });
});

describe('tokens and keys', () => {
  it('produces URL-safe access tokens', () => {
    expect(accessToken()).toMatch(/^[\w-]+$/);
    expect(accessToken()).not.toBe(accessToken());
  });

  it('produces object ids of the requested length', () => {
    expect(objectId()).toHaveLength(16);
    expect(objectId(8)).toHaveLength(8);
  });
});
