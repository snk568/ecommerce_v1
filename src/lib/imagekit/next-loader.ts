import type { ImageLoaderProps } from 'next/image';

/**
 * Registered as `images.loaderFile`, so every `next/image` builds an ImageKit
 * URL instead of going through the Next optimiser. ImageKit resizes and
 * re-encodes at its own edge — `f-auto` picks AVIF or WebP from the request
 * headers, `q-auto` sets quality per image — and no image processing runs on
 * our server.
 *
 * **The `maxw` hint.** Next 16 does not emit a `srcset` for a custom loader, so
 * the loader is called once with the largest configured device size and every
 * card would pull a 1600px file into a 190px box. `ProductImage` appends
 * `?maxw=` to say how large the image is actually drawn; the cap is applied
 * here and the hint stripped before the URL is built.
 */
export default function imagekitLoader({ src, width, quality }: ImageLoaderProps): string {
  // Blob previews mid-upload, and anything self-hosted, pass through untouched.
  if (!src.includes('imagekit.io')) return src;

  const [base, query = ''] = src.split('?');
  const params = new URLSearchParams(query);

  const hint = Number.parseInt(params.get('maxw') ?? '', 10);
  params.delete('maxw');

  const target = Number.isFinite(hint) && hint > 0 ? Math.min(width, hint) : width;

  const transforms = [
    `w-${target}`,
    quality ? `q-${quality}` : 'q-auto',
    'f-auto',
    // Never upscale: uploads are already capped at 1600px, so asking for more
    // just returns the original at its own size.
    'c-at_max',
  ];

  const rest = params.toString();
  return `${base}?${rest ? `${rest}&` : ''}tr=${transforms.join(',')}`;
}
