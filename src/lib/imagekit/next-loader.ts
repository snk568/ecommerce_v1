'use client';

import type { ImageLoaderProps } from 'next/image';

/**
 * Registered as `images.loaderFile` in next.config.ts, so every `next/image`
 * on the site builds an ImageKit URL instead of going through the Next
 * optimiser. ImageKit resizes and re-encodes at the edge, which means no image
 * processing runs on our own server and no optimiser cache has to be warmed.
 *
 * `f-auto` picks AVIF or WebP from the request headers and `q-auto` sets
 * quality per image — together the biggest win available on a page that is
 * mostly photographs.
 */
export default function imagekitLoader({ src, width, quality }: ImageLoaderProps): string {
  // Blob previews during an upload, and anything self-hosted, pass through.
  if (!src.includes('imagekit.io')) return src;

  const transforms = [`w-${width}`, quality ? `q-${quality}` : 'q-auto', 'f-auto', 'c-at_max'];
  const separator = src.includes('?') ? '&' : '?';

  return `${src}${separator}tr=${transforms.join(',')}`;
}
