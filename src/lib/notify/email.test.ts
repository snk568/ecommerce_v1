import { describe, expect, it } from 'vitest';

/**
 * The sender check exists because a malformed RESEND_FROM fails as an opaque
 * 422 from the API, and the usual cause — losing the angle brackets while
 * editing .env by hand — looks perfectly fine in a text editor.
 */
const FROM_FORMAT =
  /^(?:[^<>]*<\s*[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+\s*>|[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+)$/;

const UNVERIFIABLE = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com'];

function senderProblem(from: string): string | undefined {
  if (!FROM_FORMAT.test(from.trim())) return 'format';
  const domain = from.split('@').pop()?.replace(/>\s*$/, '').trim().toLowerCase();
  return domain && UNVERIFIABLE.includes(domain) ? 'unverifiable' : undefined;
}

describe('RESEND_FROM validation', () => {
  it('accepts a bare address', () => {
    expect(senderProblem('orders@kavicrackers.com')).toBeUndefined();
  });

  it('accepts a named address', () => {
    expect(senderProblem('Kavi Thuraiyur Crackers <orders@kavicrackers.com>')).toBeUndefined();
  });

  it('rejects a name and address with the angle brackets missing', () => {
    // The exact mistake that broke this in practice.
    expect(senderProblem('Kavi Thuraiyur Crackers orders@kavicrackers.com')).toBe('format');
  });

  it('rejects an address with no domain', () => {
    expect(senderProblem('orders@localhost')).toBe('format');
  });

  it('rejects senders on domains that can never be verified', () => {
    expect(senderProblem('Shop <shop@gmail.com>')).toBe('unverifiable');
    expect(senderProblem('shop@outlook.com')).toBe('unverifiable');
  });

  it('allows the Resend test sender', () => {
    expect(senderProblem('onboarding@resend.dev')).toBeUndefined();
  });
});
