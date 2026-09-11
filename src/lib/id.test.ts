import { describe, expect, it } from 'vitest';

import { accessToken, generateOrderNumber, objectId } from './id';

describe('generateOrderNumber', () => {
  it('encodes the date the shop owner will be reading it on', () => {
    expect(generateOrderNumber(new Date('2026-09-11T10:00:00Z'))).toMatch(/^KTC-260911-/);
  });

  it('pads single-digit months and days', () => {
    expect(generateOrderNumber(new Date('2026-01-05T10:00:00Z'))).toMatch(/^KTC-260105-/);
  });

  describe('uses the shop\'s calendar, not the server\'s', () => {
    // The regression: Vercel runs in UTC, so a late-night order in Thuraiyur
    // was filed under the previous day. 21:28 UTC is already 02:58 the next
    // morning in IST.
    it('files a late-evening UTC time under the next Indian day', () => {
      expect(generateOrderNumber(new Date('2026-09-11T21:28:00Z'))).toMatch(/^KTC-260912-/);
    });

    it('handles the exact IST midnight boundary', () => {
      // 18:30 UTC is 00:00 IST the following day.
      expect(generateOrderNumber(new Date('2026-09-11T18:29:00Z'))).toMatch(/^KTC-260911-/);
      expect(generateOrderNumber(new Date('2026-09-11T18:30:00Z'))).toMatch(/^KTC-260912-/);
    });

    it('rolls the year over on the shop\'s calendar', () => {
      // Still 2026 in UTC, already 2027 in India.
      expect(generateOrderNumber(new Date('2026-12-31T19:00:00Z'))).toMatch(/^KTC-270101-/);
    });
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
