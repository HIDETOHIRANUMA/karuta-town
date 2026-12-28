import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { check, serviceClient, subjectOf, userClient } from './backend';
import { env, LIMITS } from './env';
import { HttpError } from './http';

/** What the browser sends is already smaller than this (lib/client/photo.ts). */
export const MAX_PHOTO_BYTES = 400_000;

/** The card, if the caller may change its photo: its author, or the deck's owner. */
export async function cardForPhoto(req: Request, cardId: string) {
  const { client, jwt } = userClient(req);
  const card = check(await client.from('cards').select('id, deck_id, author_id').eq('id', cardId).maybeSingle<{ id: string; deck_id: string; author_id: string }>(), 'card');
  const me = subjectOf(jwt);
  if (card.author_id !== me) {
    const deck = check(await client.from('decks').select('owner_id').eq('id', card.deck_id).maybeSingle<{ owner_id: string }>(), 'deck');
    if (deck.owner_id !== me) throw new HttpError(403, 'not-yours');
  }
  return { card, me };
}

/** Keep a card's photo in place of the one before it. It waits for the deck's owner. */
export async function savePhoto(cardId: string, jpeg: Uint8Array): Promise<string> {
  const db = serviceClient();
  const { count, error } = await db.from('photos').select('id', { count: 'exact', head: true });
  if (error) throw new HttpError(500, 'photos', error.message);
  if ((count ?? 0) >= LIMITS.photosKept) throw new HttpError(429, 'limit');
  check(await db.from('photos').delete().eq('card_id', cardId).select('id'), 'old photo');
  const photo = check(await db.from('photos').insert({ card_id: cardId, jpeg: Buffer.from(jpeg).toString('base64') }).select('id').single<{ id: string }>(), 'photo');
  check(await db.from('cards').update({ photo_id: photo.id, photo_state: 'waiting' }).eq('id', cardId).select('id').maybeSingle(), 'card');
  return photo.id;
}

export async function photoBytes(id: string): Promise<Uint8Array | null> {
  const { data } = await serviceClient().from('photos').select('jpeg').eq('id', id).maybeSingle<{ jpeg: string }>();
  return data && Buffer.from(data.jpeg, 'base64');
}

const HOUR = 3_600_000;
const sign = (id: string, until: number) => createHmac('sha256', env.seatSecret()).update(`photo|${id}|${until}`).digest('base64url').slice(0, 32);

/**
 * A link that shows one photo for one to two hours. It is given out only after row level
 * security has said the caller may see the card. It ends on the hour, so asking again gives
 * the same link and the browser keeps the picture.
 */
export function photoLink(id: string, now = Date.now()): string {
  const until = (Math.floor(now / HOUR) + 2) * HOUR;
  return `/api/photo/${id}?until=${until}&sig=${sign(id, until)}`;
}

export function photoLinkHolds(id: string, until: number, sig: string, now = Date.now()): boolean {
  const want = Buffer.from(sign(id, until));
  const given = Buffer.from(sig);
  return until > now && given.length === want.length && timingSafeEqual(given, want);
}
