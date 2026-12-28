import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { clientAddress, media } = await import('../http');
const { photoLink, photoLinkHolds } = await import('../photos');

const HOUR = 3_600_000;
const id = '3f0e8a52-7c0e-4b1e-9f55-0d7d0b8a1c11';
const now = Date.UTC(2027, 0, 20, 9, 41);

describe('a link to a photo', () => {
  beforeAll(() => {
    process.env.KT_SEAT_SECRET = 'a secret for tests only';
  });
  const parts = (link: string) => {
    const q = new URL(link, 'https://karuta.town').searchParams;
    return [Number(q.get('until')), q.get('sig')!] as const;
  };

  it('holds for at least an hour, then ends', () => {
    const [until, sig] = parts(photoLink(id, now));
    expect(photoLinkHolds(id, until, sig, now)).toBe(true);
    expect(photoLinkHolds(id, until, sig, now + HOUR)).toBe(true);
    expect(photoLinkHolds(id, until, sig, now + 2 * HOUR)).toBe(false);
  });
  it('can’t be stretched or moved to another photo', () => {
    const [until, sig] = parts(photoLink(id, now));
    expect(photoLinkHolds(id, until + HOUR, sig, now)).toBe(false);
    expect(photoLinkHolds(id.replace('3f', '4f'), until, sig, now)).toBe(false);
    expect(photoLinkHolds(id, until, sig.slice(1), now)).toBe(false);
    expect(photoLinkHolds(id, NaN, '', now)).toBe(false);
  });
  it('is the same link all hour, so the browser keeps the picture', () => {
    expect(photoLink(id, now)).toBe(photoLink(id, now + 60_000));
  });
});

describe('a visitor’s address', () => {
  const from = (headers: Record<string, string>) => clientAddress(new Request('https://karuta.town/api', { headers }));

  it('is the one CloudFront saw, not one the visitor made up', () => {
    expect(from({ 'cloudfront-viewer-address': '198.51.100.7:46532', 'x-forwarded-for': '203.0.113.9, 198.51.100.7' })).toBe('198.51.100.7');
    expect(from({ 'x-forwarded-for': '203.0.113.9' })).toBe('local');
  });
  it('is one for a whole IPv6 home', () => {
    const home = from({ 'cloudfront-viewer-address': '2001:0db8:0000:0042:1111:2222:3333:4444:46532' });
    expect(home).toBe('2001:db8:0:42');
    expect(from({ 'cloudfront-viewer-address': '2001:db8:0:42::9:51000' })).toBe(home);
    expect(from({ 'cloudfront-viewer-address': '2001:db8:0:43::9:51000' })).not.toBe(home);
  });
});

describe('media', () => {
  const file = Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const ask = (range?: string) => media(new Request('https://karuta.town/clip', { headers: range ? { range } : {} }), file, { 'content-type': 'audio/mpeg' });
  const got = async (res: Response) => [res.status, res.headers.get('content-range'), [...new Uint8Array(await res.arrayBuffer())]];

  it('answers whole, or the part a player asks for', async () => {
    expect(await got(ask())).toEqual([200, null, [...file]]);
    expect(await got(ask('bytes=0-1'))).toEqual([206, 'bytes 0-1/10', [0, 1]]);
    expect(await got(ask('bytes=7-'))).toEqual([206, 'bytes 7-9/10', [7, 8, 9]]);
    expect(await got(ask('bytes=-3'))).toEqual([206, 'bytes 7-9/10', [7, 8, 9]]);
    expect(await got(ask('bytes=4-99'))).toEqual([206, 'bytes 4-9/10', [4, 5, 6, 7, 8, 9]]);
    expect(await got(ask('bytes=12-'))).toEqual([416, 'bytes */10', []]);
  });
});
