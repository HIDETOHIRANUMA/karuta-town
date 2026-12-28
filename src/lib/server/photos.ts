import 'server-only';
import { randomBytes } from 'node:crypto';
import { check, subjectOf, userClient } from './backend';
import { HttpError } from './http';

export const MAX_PHOTO_BYTES = 2_500_000;

export function photoKey(deckId: string, cardId: string): string {
  return `decks/${deckId}/cards/${cardId}/${randomBytes(16).toString('hex')}.jpg`;
}

export function isPhotoKeyOf(key: string, deckId: string, cardId: string): boolean {
  return new RegExp(`^decks/${deckId}/cards/${cardId}/[0-9a-f]{32}\\.jpg$`).test(key);
}

/** The card, if the caller may change its photo: its author, or the deck's owner. */
export async function cardForPhoto(req: Request, cardId: string) {
  const { client, jwt } = userClient(req);
  const card = check(
    await client
      .from('cards')
      .select('id, deck_id, author_id, image_key, image_state, image_labels')
      .eq('id', cardId)
      .maybeSingle<{ id: string; deck_id: string; author_id: string; image_key: string | null; image_state: string; image_labels: string[] }>(),
    'card',
  );
  const me = subjectOf(jwt);
  if (card.author_id !== me) {
    const deck = check(await client.from('decks').select('owner_id').eq('id', card.deck_id).maybeSingle<{ owner_id: string }>(), 'deck');
    if (deck.owner_id !== me) throw new HttpError(403, 'not-yours');
  }
  return { card, me, client };
}
