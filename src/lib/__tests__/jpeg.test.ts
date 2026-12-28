import { describe, expect, it } from 'vitest';
import { cleanJpeg } from '../jpeg';

const segment = (marker: number, body: number[]) => [0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 0xff, ...body];
const words = (s: string) => [...s].map((c) => c.charCodeAt(0));

const jfif = segment(0xe0, [...words('JFIF'), 0, 1, 2, 0, 0, 1, 0, 1, 0, 0]);
const exif = segment(0xe1, [...words('Exif'), 0, 0, ...words('GPS 34.6N 138.1E')]);
const comment = segment(0xfe, words('taken by a child'));
const tables = segment(0xdb, Array(65).fill(1));
const frame = (w: number, h: number) => segment(0xc0, [8, h >> 8, h & 0xff, w >> 8, w & 0xff, 1, 1, 0x11, 0]);
const scan = [...segment(0xda, [1, 1, 0, 0, 63, 0]), 0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56];
const jpeg = (...parts: number[][]) => Uint8Array.from([0xff, 0xd8, ...parts.flat(), 0xff, 0xd9]);

describe('cleanJpeg', () => {
  it('keeps the picture and drops where, when and by whom it was taken', () => {
    const out = cleanJpeg(jpeg(jfif, exif, comment, tables, frame(1200, 900), scan))!;
    expect([out.width, out.height]).toEqual([1200, 900]);
    expect(out.bytes).toEqual(jpeg(jfif, tables, frame(1200, 900), scan));
  });
  it('drops anything hidden after the end of the picture', () => {
    const plain = jpeg(tables, frame(8, 8), scan);
    expect(cleanJpeg(Uint8Array.from([...plain, ...words('<script>')]))!.bytes).toEqual(plain);
  });
  it('keeps every scan of a progressive picture', () => {
    const two = jpeg(tables, frame(8, 8), scan, tables, scan);
    expect(cleanJpeg(two)!.bytes).toEqual(two);
  });
  it('refuses what is not a sound JPEG', () => {
    expect(cleanJpeg(Uint8Array.from(words('<svg onload=alert(1)>')))).toBeNull();
    expect(cleanJpeg(Uint8Array.from(jpeg(tables, frame(8, 8), scan).slice(0, -6)))).toBeNull();
    expect(cleanJpeg(jpeg(tables, frame(20000, 20000), scan))).toBeNull();
    expect(cleanJpeg(jpeg(tables, scan))).toBeNull();
    expect(cleanJpeg(new Uint8Array())).toBeNull();
  });
});
