'use client';

import { MAX_IMAGE_DIMENSION, MAX_UPLOAD_BYTES } from '@/lib/constants';

import type { StoredImage } from '@/lib/db/types';

export class UploadError extends Error {
  readonly messageKey: string;

  constructor(messageKey: string) {
    super(messageKey);
    this.name = 'UploadError';
    this.messageKey = messageKey;
  }
}

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

function scaleToFit(width: number, height: number, max: number) {
  if (width <= max && height <= max) return { width, height };
  const ratio = Math.min(max / width, max / height);
  return { width: Math.round(width * ratio), height: Math.round(height * ratio) };
}

/**
 * Downscales before upload.
 *
 * ImageKit resizes on delivery anyway, so this is not about display size — it
 * is about the upload itself. A 6MB photo straight off a phone takes close to a
 * minute on rural 4G and eats the storage allowance; re-encoded at 1600px it is
 * a few hundred kilobytes. Drawing through a canvas also discards EXIF, so the
 * GPS tag a camera attaches never leaves the device.
 */
async function prepare(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  if (!ACCEPTED.includes(file.type)) throw new UploadError('type');

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new UploadError('corrupt');
  }

  try {
    const { width, height } = scaleToFit(bitmap.width, bitmap.height, MAX_IMAGE_DIMENSION);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) throw new UploadError('canvas');

    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new UploadError('encode'))),
        'image/webp',
        0.85
      );
    });

    if (blob.size > MAX_UPLOAD_BYTES) throw new UploadError('size');

    return { blob, width, height };
  } finally {
    bitmap.close();
  }
}

type AuthResponse = {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
  folder: string;
};

/**
 * Browser to ImageKit directly. The bytes never pass through this application's
 * server, so hosting request-body limits and function timeouts do not apply.
 */
export async function uploadImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<StoredImage> {
  const { blob, width, height } = await prepare(file);

  const authResponse = await fetch('/api/admin/upload/auth', { method: 'POST' });
  if (!authResponse.ok) throw new UploadError('auth');
  const auth = (await authResponse.json()) as AuthResponse;

  const form = new FormData();
  form.append('file', blob, `${crypto.randomUUID()}.webp`);
  form.append('fileName', `${crypto.randomUUID()}.webp`);
  form.append('publicKey', auth.publicKey);
  form.append('signature', auth.signature);
  form.append('expire', String(auth.expire));
  form.append('token', auth.token);
  form.append('folder', auth.folder);
  form.append('useUniqueFileName', 'true');

  const result = await new Promise<{ fileId: string; filePath: string; url: string }>(
    (resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open('POST', 'https://upload.imagekit.io/api/v1/files/upload');

      request.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      });

      request.addEventListener('load', () => {
        if (request.status >= 200 && request.status < 300) {
          resolve(JSON.parse(request.responseText));
        } else {
          reject(new UploadError('upload'));
        }
      });

      request.addEventListener('error', () => reject(new UploadError('upload')));
      request.addEventListener('abort', () => reject(new UploadError('upload')));
      request.send(form);
    }
  );

  return {
    fileId: result.fileId,
    filePath: result.filePath,
    url: result.url,
    width,
    height,
  };
}
