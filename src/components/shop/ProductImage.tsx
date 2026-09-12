import Image from 'next/image';

import { LogoMark } from '@/components/brand/Logo';
import { cn } from '@/lib/utils';

import type { StoredImage } from '@/lib/db/types';

type ProductImageProps = {
  image?: StoredImage;
  alt: string;
  sizes: string;
  /**
   * Roughly the widest this image is ever drawn, in device pixels. Without a
   * srcset the loader is otherwise called with the largest configured size, so
   * a 190px card would download a 1600px file.
   */
  maxWidth?: number;
  /** Only the handful of cards above the fold should skip lazy loading. */
  priority?: boolean;
  className?: string;
};

export function ProductImage({
  image,
  alt,
  sizes,
  maxWidth,
  priority,
  className,
}: ProductImageProps) {
  if (!image) {
    return (
      <div className={cn('bg-surface-sunken grid place-items-center', className)}>
        <LogoMark className="size-10 opacity-20" />
        <span className="sr-only">{alt}</span>
      </div>
    );
  }

  // Read and stripped by the ImageKit loader.
  const src = maxWidth ? `${image.url}?maxw=${maxWidth}` : image.url;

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
      src={src}
    />
  );
}
