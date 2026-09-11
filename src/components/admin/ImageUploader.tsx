'use client';

import { ChevronLeft, ChevronRight, ImagePlus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { Spinner } from '@/components/ui/Spinner';
import { apiRequest } from '@/lib/admin-client';
import { MAX_IMAGES_PER_PRODUCT } from '@/lib/constants';
import { UploadError, uploadImage } from '@/lib/imagekit/client';
import { cn } from '@/lib/utils';

import type { StoredImage } from '@/lib/db/types';

type ImageUploaderProps = {
  images: StoredImage[];
  onChange: (images: StoredImage[]) => void;
};

const ERROR_KEYS = {
  type: 'uploadErrorType',
  size: 'uploadErrorSize',
  corrupt: 'uploadErrorCorrupt',
  canvas: 'uploadErrorCanvas',
  encode: 'uploadErrorEncode',
  upload: 'uploadErrorUpload',
  auth: 'uploadErrorAuth',
} as const;

/**
 * Photos go from the browser straight to ImageKit. The server only ever issues
 * a short-lived signed token; the bytes never pass through this application, so
 * hosting request-body limits and function timeouts do not apply.
 */
export function ImageUploader({ images, onChange }: ImageUploaderProps) {
  const t = useTranslations('admin');
  const inputRef = useRef<HTMLInputElement>(null);

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);

  const remaining = MAX_IMAGES_PER_PRODUCT - images.length;

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;

    const selected = Array.from(files);

    if (selected.length > remaining) {
      toast.error(t('uploadErrorMax', { max: MAX_IMAGES_PER_PRODUCT }));
      return;
    }

    setBusy(true);
    const uploaded: StoredImage[] = [];

    try {
      for (const [index, file] of selected.entries()) {
        const image = await uploadImage(file, (percent: number) =>
          setProgress(Math.round(((index + percent / 100) / selected.length) * 100))
        );
        uploaded.push(image);
      }

      if (uploaded.length > 0) onChange([...images, ...uploaded]);
    } catch (error) {
      const key = error instanceof UploadError ? error.messageKey : 'upload';
      toast.error(t(ERROR_KEYS[key as keyof typeof ERROR_KEYS] ?? 'uploadErrorUpload'));

      // Anything that did land before the failure is still kept, so a partial
      // batch is not silently thrown away.
      if (uploaded.length > 0) onChange([...images, ...uploaded]);
    } finally {
      setBusy(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function removeAt(index: number) {
    const image = images[index];
    if (!image) return;

    onChange(images.filter((_, position) => position !== index));

    // Deleted immediately rather than on save — a photo added and then removed
    // would otherwise sit in storage forever, referenced by nothing.
    await apiRequest('/api/admin/upload', { method: 'DELETE', body: { fileId: image.fileId } });
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;

    const next = [...images];
    const [moved] = next.splice(index, 1);
    if (moved) next.splice(target, 0, moved);
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-3">
      {images.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((image, index) => (
            <li
              className="relative overflow-hidden rounded-xl bg-surface shadow-card"
              key={image.fileId}
            >
              <div className="relative aspect-square">
                <Image alt="" className="object-cover" fill sizes="200px" src={image.url} />
              </div>

              {index === 0 ? (
                <span className="absolute left-2 top-2 rounded-full bg-maroon px-2 py-1 text-[0.65rem] font-bold text-maroon-foreground">
                  {t('uploadPrimary')}
                </span>
              ) : null}

              <button
                aria-label={t('uploadRemove')}
                className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-surface/90 text-ink shadow-card backdrop-blur transition-colors hover:bg-maroon hover:text-maroon-foreground"
                onClick={() => void removeAt(index)}
                type="button"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>

              <div className="flex border-t border-border">
                <button
                  aria-label={t('uploadMoveLeft')}
                  className="grid flex-1 place-items-center py-2 text-ink-muted transition-colors hover:bg-surface-sunken disabled:opacity-30"
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                  type="button"
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                </button>
                <button
                  aria-label={t('uploadMoveRight')}
                  className="grid flex-1 place-items-center border-l border-border py-2 text-ink-muted transition-colors hover:bg-surface-sunken disabled:opacity-30"
                  disabled={index === images.length - 1}
                  onClick={() => move(index, 1)}
                  type="button"
                >
                  <ChevronRight aria-hidden="true" className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {remaining > 0 ? (
        <div
          className={cn(
            'rounded-2xl border-2 border-dashed p-8 text-center transition-colors',
            dragging ? 'border-saffron bg-saffron-subtle' : 'border-border-strong bg-surface-warm'
          )}
          onDragLeave={() => setDragging(false)}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void handleFiles(event.dataTransfer.files);
          }}
        >
          <input
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            disabled={busy}
            id="product-images"
            multiple
            onChange={(event) => void handleFiles(event.target.files)}
            ref={inputRef}
            type="file"
          />

          {busy ? (
            <div className="flex flex-col items-center gap-3">
              <Spinner />
              <p className="text-sm font-semibold">
                {t('uploading')} {progress}%
              </p>
              <div className="h-1.5 w-44 overflow-hidden rounded-full bg-surface-sunken">
                <div
                  className="h-full rounded-full bg-green transition-[width] duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            <label
              className="flex cursor-pointer flex-col items-center gap-2"
              htmlFor="product-images"
            >
              <ImagePlus aria-hidden="true" className="size-7 text-ink-subtle" />
              <span className="text-sm font-semibold">{t('uploadDrop')}</span>
              <span className="text-xs text-ink-muted">{t('uploadHint')}</span>
            </label>
          )}
        </div>
      ) : null}

      <p className="text-xs text-ink-muted">{t('imagesHint', { max: MAX_IMAGES_PER_PRODUCT })}</p>
    </div>
  );
}
