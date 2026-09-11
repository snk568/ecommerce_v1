import { describe, expect, it } from 'vitest';

import { SHOP_TIME_ZONE } from './constants';

/**
 * Vercel runs in UTC. Every date a human reads — an enquiry timestamp, the date
 * inside an order number — has to be rendered on the shop's clock instead, or
 * a 2am order in Thuraiyur shows as the previous evening.
 */
describe('SHOP_TIME_ZONE', () => {
  it('is a real IANA zone', () => {
    expect(() =>
      new Intl.DateTimeFormat('en', { timeZone: SHOP_TIME_ZONE }).format(new Date())
    ).not.toThrow();
  });

  it('defaults to India, where the shop is', () => {
    expect(SHOP_TIME_ZONE).toBe('Asia/Kolkata');
  });

  it('shifts a late UTC evening into the next Indian morning', () => {
    const formatted = new Intl.DateTimeFormat('en', {
      timeZone: SHOP_TIME_ZONE,
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: 'numeric',
    }).format(new Date('2026-09-11T22:47:00Z'));

    // The exact case from the admin panel: shown as 11 Sept 10:47 PM in UTC.
    expect(formatted).toContain('Sep 12');
    expect(formatted).toContain('4:17');
  });
});
