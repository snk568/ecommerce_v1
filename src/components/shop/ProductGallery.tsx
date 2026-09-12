'use client';

import { useRef, useState } from 'react';

import { cn } from '@/lib/utils';

import { ProductImage } from './ProductImage';

import type { StoredImage } from '@/lib/db/types';

/**
 * Main image with thumbnails beneath. No carousel library: with at most four
 * photos, thumbnails are faster to use than swiping and need no JavaScript to
 * understand.
 *
 * Arrow keys move between them. Tabbing through four separate buttons to reach
 * the fourth photo is tedious, and arrow-key navigation within a group is what
 * the pattern expects.
 */
export function ProductGallery({ images, alt }: { images: StoredImage[]; alt: string }) {
  const [active, setActive] = useState(0);
  const thumbs = useRef<Array<HTMLButtonElement | null>>([]);

  const current = images[active] ?? images[0];

  function focusThumb(index: number) {
    const next = (index + images.length) % images.length;
    setActive(next);
    thumbs.current[next]?.focus();
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="bg-surface shadow-card relative aspect-square overflow-hidden rounded-2xl">
        <ProductImage
          alt={alt}
          className="size-full"
          image={current}
          priority
          maxWidth={1280}
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
      </div>

      {images.length > 1 ? (
        <div
          className="grid grid-cols-4 gap-2"
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight') {
              event.preventDefault();
              focusThumb(active + 1);
            } else if (event.key === 'ArrowLeft') {
              event.preventDefault();
              focusThumb(active - 1);
            }
          }}
          role="group"
        >
          {images.map((image, index) => (
            <button
              aria-current={index === active ? 'true' : undefined}
              aria-label={`${alt} ${index + 1}`}
              className={cn(
                'relative block aspect-square w-full overflow-hidden rounded-xl transition-all',
                index === active
                  ? 'ring-maroon ring-offset-paper ring-2 ring-offset-2'
                  : 'opacity-70 hover:opacity-100'
              )}
              key={image.fileId}
              onClick={() => setActive(index)}
              ref={(node) => {
                thumbs.current[index] = node;
              }}
              type="button"
            >
              <ProductImage
                alt=""
                className="size-full"
                image={image}
                maxWidth={192}
                sizes="120px"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
