// A JPEG is a row of labelled segments followed by the picture. This keeps the segments a
// picture needs and leaves the rest behind: EXIF (the place, the time, the camera), XMP,
// comments, thumbnails, colour profiles, and anything hidden after the end.

export type Picture = { bytes: Uint8Array; width: number; height: number };

const MAX_SIDE = 4096;
const isFrame = (marker: number) => marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;

/** The same picture with nothing but the picture in it, or null when it is not a sound JPEG. */
export function cleanJpeg(file: Uint8Array): Picture | null {
  if (file[0] !== 0xff || file[1] !== 0xd8) return null;
  const kept: Uint8Array[] = [file.subarray(0, 2)];
  let width = 0;
  let height = 0;
  let at = 2;
  while (at + 4 <= file.length) {
    if (file[at] !== 0xff) return null;
    const marker = file[at + 1];
    if (marker === 0xff) {
      at++;
      continue;
    }
    const length = (file[at + 2] << 8) | file[at + 3];
    const end = at + 2 + length;
    if (length < 2 || end > file.length) return null;
    if (isFrame(marker)) {
      if (length < 8) return null;
      height = (file[at + 5] << 8) | file[at + 6];
      width = (file[at + 7] << 8) | file[at + 8];
      if (!width || !height || width > MAX_SIDE || height > MAX_SIDE) return null;
    }
    // APP0 (JFIF) and APP14 (Adobe) say how to read the colours; the other APPs and comments go.
    const wanted = marker === 0xe0 || marker === 0xee || !((marker >= 0xe0 && marker <= 0xef) || marker === 0xfe);
    if (wanted) kept.push(file.subarray(at, end));
    at = end;
    if (marker !== 0xda) continue;

    // The picture itself: it runs to the next marker that is not a stuffed zero or a restart.
    let next = at;
    while (next + 1 < file.length && !(file[next] === 0xff && file[next + 1] !== 0 && !(file[next + 1] >= 0xd0 && file[next + 1] <= 0xd7))) next++;
    if (next + 1 >= file.length || !width) return null;
    kept.push(file.subarray(at, next));
    at = next;
    if (file[at + 1] === 0xd9) {
      kept.push(file.subarray(at, at + 2));
      const bytes = new Uint8Array(kept.reduce((n, part) => n + part.length, 0));
      let to = 0;
      for (const part of kept) {
        bytes.set(part, to);
        to += part.length;
      }
      return { bytes, width, height };
    }
  }
  return null;
}
