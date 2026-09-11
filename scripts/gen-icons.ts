import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import sharp from 'sharp';

/**
 * Rasterises the hand-drawn mark into the PNG sizes browsers and phones ask
 * for. The SVG stays the source of truth, so changing the logo means editing
 * one file and re-running this.
 */
const SOURCE = resolve(process.cwd(), 'src/app/icon.svg');

const OUTPUTS = [
  { path: 'src/app/apple-icon.png', size: 180 },
  { path: 'public/icons/icon-192.png', size: 192 },
  { path: 'public/icons/icon-512.png', size: 512 },
  { path: 'public/icons/maskable-512.png', size: 512, padding: 0.1 },
];

async function main() {
  const svg = await readFile(SOURCE);
  await mkdir(resolve(process.cwd(), 'public/icons'), { recursive: true });

  for (const output of OUTPUTS) {
    const inner = output.padding
      ? Math.round(output.size * (1 - output.padding * 2))
      : output.size;

    let image = sharp(svg, { density: 512 }).resize(inner, inner);

    if (output.padding) {
      const margin = Math.round((output.size - inner) / 2);
      image = image.extend({
        top: margin,
        bottom: margin,
        left: margin,
        right: margin,
        // Matches the mark's own plate so a maskable icon has no seam.
        background: '#7A1522',
      });
    }

    await writeFile(resolve(process.cwd(), output.path), await image.png().toBuffer());
    console.log(`  wrote  ${output.path}  ${output.size}x${output.size}`);
  }

  console.log('\nIcons generated.\n');
}

void main().catch((error: unknown) => {
  console.error('\nIcon generation failed:', error);
  process.exit(1);
});
