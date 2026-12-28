import { check, subjectOf, userClient } from '@/lib/server/backend';
import { body, handle, json, uuid } from '@/lib/server/http';
import { photoLink } from '@/lib/server/photos';

// Links to the photos a member may see: the owner sees every photo, a writer sees approved
// photos and their own. A link lasts at least an hour; the page asks again after that.
export async function POST(req: Request) {
  return handle(async () => {
    const input = await body<{ deckId?: string }>(req);
    const deckId = uuid(input.deckId, 'deckId');
    const { client, jwt } = userClient(req);
    const me = subjectOf(jwt);
    const deck = check(await client.from('decks').select('owner_id').eq('id', deckId).maybeSingle<{ owner_id: string }>(), 'deck');
    const cards = check(
      await client.from('cards').select('id, author_id, photo_id, photo_state').eq('deck_id', deckId).not('photo_id', 'is', null),
      'cards',
    ) as { id: string; author_id: string; photo_id: string; photo_state: string }[];
    const visible = cards.filter((c) => deck.owner_id === me || c.author_id === me || c.photo_state === 'approved');
    return json({ urls: Object.fromEntries(visible.map((c) => [c.id, photoLink(c.photo_id)])) });
  });
}
