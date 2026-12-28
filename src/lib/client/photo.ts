'use client';

/**
 * Make an upload-ready JPEG on the device: turned the right way up, at most 1200 px on the long
 * side (over 300 dots an inch on a printed card) and small enough to keep in the database.
 * Drawing through a canvas leaves every EXIF field behind, the GPS position included, so where
 * a child took the photo never leaves the device.
 */
export async function toUploadJpeg(file: File, maxSide = 1200, maxBytes = 300_000): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  for (let quality = 0.84; ; quality -= 0.1) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob) throw new Error('could not encode');
    if (blob.size <= maxBytes || quality < 0.45) return blob;
  }
}
