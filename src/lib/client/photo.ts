'use client';

import { MAX_PHOTO_BYTES } from '../jpeg';

const encode = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('could not encode'))), 'image/jpeg', quality));

/**
 * Make an upload-ready JPEG on the device: turned the right way up, at most 1200 px on the long
 * side (over 300 dots an inch on a printed card) and small enough to keep in the database: first
 * by a lower quality, then, for the rare picture that needs it, by fewer pixels.
 * Drawing through a canvas leaves every EXIF field behind, the GPS position included, so where
 * a child took the photo never leaves the device.
 */
export async function toUploadJpeg(file: File, maxSide = 1200, maxBytes = MAX_PHOTO_BYTES): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  try {
    for (let scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height)); ; scale *= 0.8) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.84, 0.74, 0.64, 0.54, 0.44]) {
        const blob = await encode(canvas, quality);
        if (blob.size <= maxBytes) return blob;
      }
    }
  } finally {
    bitmap.close();
  }
}
