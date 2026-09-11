import Image from 'next/image';

import { LogoMark } from '@/components/brand/Logo';
import { cn } from '@/lib/utils';

import type { StoredImage } from '@/lib/db/types';

type ProductImageProps = {
  image?: StoredImage;
  alt: string;
  sizes: string;
  /** Only the handful of cards above the fold should skip lazy loading. */
  priority?: boolean;
  className?: string;
};

export function ProductImage({ image, alt, sizes, priority, className }: ProductImageProps) {
  if (!image) {
    return (
      <div className={cn('grid place-items-center bg-surface-sunken', className)}>
        <LogoMark className="size-10 opacity-20" />
        <span className="sr-only">{alt}</span>
      </div>
    );
  }

  return (
    <Image
      alt={alt}
      className={cn('object-cover', className)}
      fill
      // ImageKit generates the placeholder too, so no base64 blob is shipped in
      // the HTML for every card on the page.
      blurDataURL={`${image.url}?tr=w-24,q-20,bl-8,f-auto`}
      loading={priority ? 'eager' : 'lazy'}
      placeholder="blur"
      priority={priority}
      sizes={sizes}
      src={image.url}
    />
  );
}
