// A JPEG is a row of labelled segments followed by the picture. This keeps the segments a
// picture needs and leaves the rest behind: EXIF (the place, the time, the camera), XMP,
// comments, thumbnails, colour profiles, and anything hidden after the end.

/** What a browser may send and the database keeps for one card. */
export const MAX_PHOTO_BYTES = 300_000;

export type Picture = { bytes: Uint8Array; width: number; height: number };

const MAX_SIDE = 4096;
const isFrame = (marker: number) => marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
/** Tables (quantization, Huffman, arithmetic), the restart interval, and the start of a scan. */
const NEEDED = new Set([0xdb, 0xc4, 0xcc, 0xdd, 0xda]);

/** The two notes that say how the colours are meant, in their plain form; null for any other note. */
function colourNote(segment: Uint8Array): Uint8Array | null {
  const marker = segment[1];
  const name = String.fromCharCode(...segment.subarray(4, 9));
  // JFIF: version, units and density, and no thumbnail after them.
  if (marker === 0xe0 && name === 'JFIF\0' && segment.length >= 18) return Uint8Array.of(0xff, 0xe0, 0, 16, ...segment.subarray(4, 16), 0, 0);
  return marker === 0xee && name === 'Adobe' && segment.length === 16 ? segment : null;
}

/** The same picture with nothing but the picture in it, or null when it is not a sound JPEG. */
export function cleanJpeg(file: Uint8Array): Picture | null {
  if (file[0] !== 0xff || file[1] !== 0xd8) return null;
  const kept: Uint8Array[] = [file.subarray(0, 2)];
  let width = 0;
  let height = 0;
  const noted = new Set<number>();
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
    const segment = file.subarray(at, end);
    if (NEEDED.has(marker) || isFrame(marker)) kept.push(segment);
    else {
      const note = noted.has(marker) ? null : colourNote(segment);
      if (note) kept.push(note);
      noted.add(marker);
    }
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
