import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { config } from 'dotenv';

/**
 * Scripts run outside Next.js, which means none of the `.env` loading it does
 * for you happens here. Load the same files by hand, preferring `.env.local`
 * the way Next does.
 */
export function loadEnv(): void {
  for (const file of ['.env.local', '.env']) {
    const path = resolve(process.cwd(), file);
    if (existsSync(path)) config({ path, quiet: true });
  }

  if (!process.env.MONGODB_URI) {
    console.error('\nMONGODB_URI is not set.');
    console.error('Copy .env.example to .env.local and fill it in first.\n');
    process.exit(1);
  }
}
