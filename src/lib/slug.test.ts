import { describe, expect, it } from 'vitest';

import { slugify, uniqueSlug } from './slug';

describe('slugify', () => {
  it('lowercases and hyphenates', () => {
    expect(slugify('Flower Pot Big')).toBe('flower-pot-big');
  });

  it('strips punctuation and collapses separators', () => {
    expect(slugify('7 cm  Electric  Sparklers!!')).toBe('7-cm-electric-sparklers');
  });

  it('trims leading and trailing hyphens', () => {
    expect(slugify('  --Deluxe Gift Box--  ')).toBe('deluxe-gift-box');
  });

  it('strips accents rather than dropping the letters', () => {
    expect(slugify('Crème Brûlée')).toBe('creme-brulee');
  });

  it('returns empty for a name with no Latin characters', () => {
    // Tamil names fall back to the English one upstream, which is why product
    // slugs are always derived from name.en.
    expect(slugify('புஸ்வாணம்')).toBe('');
  });

  it('caps the length', () => {
    expect(slugify('a'.repeat(200)).length).toBe(80);
  });
});

describe('uniqueSlug', () => {
  it('returns the base when it is free', async () => {
    expect(await uniqueSlug('Sparklers', async () => false)).toBe('sparklers');
  });

  it('appends a counter until it finds a free slug', async () => {
    const taken = new Set(['sparklers', 'sparklers-2', 'sparklers-3']);
    expect(await uniqueSlug('Sparklers', async (candidate) => taken.has(candidate))).toBe(
      'sparklers-4'
    );
  });

  it('falls back to a usable slug when the name has no Latin characters', async () => {
    expect(await uniqueSlug('புஸ்வாணம்', async () => false)).toBe('item');
  });
});
