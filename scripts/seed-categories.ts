import mongoose from 'mongoose';

import { loadEnv } from './env';

/**
 * The standard Sivakasi category list, in both languages.
 *
 * This is a starting point, not a fixed taxonomy — the shop owner can rename,
 * reorder, delete or add to any of it from the admin panel afterwards. Running
 * the script twice is safe: existing categories are left exactly as they are.
 */
const CATEGORIES = [
  { slug: 'sparklers', en: 'Sparklers', ta: 'மத்தாப்புகள்' },
  { slug: 'flower-pots', en: 'Flower Pots', ta: 'புஸ்வாணங்கள்' },
  { slug: 'ground-chakkar', en: 'Ground Chakkar', ta: 'தரை சக்கரம்' },
  { slug: 'twinkling-star', en: 'Twinkling Star', ta: 'மின்னும் நட்சத்திரம்' },
  { slug: 'rockets', en: 'Rockets', ta: 'ராக்கெட்டுகள்' },
  { slug: 'single-sound-crackers', en: 'Single Sound Crackers', ta: 'ஒற்றை சத்த வெடிகள்' },
  { slug: 'garland-crackers', en: 'Garland Crackers', ta: 'சரவெடிகள்' },
  { slug: 'atom-bombs', en: 'Bombs', ta: 'வெடி குண்டுகள்' },
  { slug: 'sky-shots', en: 'Sky Shots', ta: 'வானவேடிக்கை' },
  { slug: 'fountains', en: 'Fountains', ta: 'நீரூற்று வகைகள்' },
  { slug: 'day-time-crackers', en: 'Day Time Crackers', ta: 'பகல் நேர வெடிகள்' },
  { slug: 'fancy-novelties', en: 'Fancy Novelties', ta: 'சிறப்பு வகைகள்' },
  { slug: 'kids-special', en: 'Kids Special', ta: 'குழந்தைகள் சிறப்பு' },
  { slug: 'gift-boxes', en: 'Gift Boxes', ta: 'பரிசுப் பெட்டிகள்' },
] as const;

async function main() {
  loadEnv();

  const { connectToDatabase } = await import('../src/lib/db/mongoose');
  const { Category } = await import('../src/lib/models/Category');

  try {
    await connectToDatabase();

    let created = 0;
    let skipped = 0;

    for (const [index, category] of CATEGORIES.entries()) {
      const existing = await Category.findOne({ slug: category.slug });

      if (existing) {
        skipped += 1;
        continue;
      }

      await Category.create({
        slug: category.slug,
        name: { en: category.en, ta: category.ta },
        sortOrder: index,
        isActive: true,
      });

      created += 1;
      console.log(`  added  ${category.en}`);
    }

    console.log(`\n${created} categories added, ${skipped} already there.`);
    console.log('Edit, reorder or delete any of them at /admin/categories.\n');
  } finally {
    await mongoose.disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error('\nSeeding failed:', error);
  process.exit(1);
});
