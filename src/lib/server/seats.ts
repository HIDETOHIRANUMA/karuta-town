import 'server-only';
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { env } from './env';

// Seat codes are typed by children if a scan fails, so no 0/o, 1/l/i.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

export function newSeatCode(): string {
  let s = '';
  for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

export function hashSeatCode(code: string): string {
  return createHmac('sha256', env.seatSecret()).update(code.trim().toLowerCase()).digest('hex');
}

export function seatCodeMatches(code: string, hash: string): boolean {
  const a = Buffer.from(hashSeatCode(code), 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

/** A password nobody types: the server hands it to the browser once, to sign in with. */
export function oneTimePassword(): string {
  return randomBytes(24).toString('base64url');
}

/** Guest accounts get addresses under .invalid, a name reserved never to receive mail. */
export function seatEmail(seatId: string): string {
  return `seat-${seatId}@seats.karuta-town.invalid`;
}
export function sandboxEmail(id: string): string {
  return `sandbox-${id}@sandbox.karuta-town.invalid`;
}
