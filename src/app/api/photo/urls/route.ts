import { storage } from '@/lib/server/aws';
import { check, subjectOf, userClient } from '@/lib/server/backend';
import { body, handle, json, uuid } from '@/lib/server/http';

// Links to the photos a member may see: the owner sees every photo, a writer sees approved
// photos and their own. Links last an hour; the page asks again after that.
export async function POST(req: Request) {
  return handle(async () => {
    const input = await body<{ deckId?: string }>(req);
    const deckId = uuid(input.deckId, 'deckId');
    const { client, jwt } = userClient(req);
    const me = subjectOf(jwt);
    const deck = check(await client.from('decks').select('owner_id').eq('id', deckId).maybeSingle<{ owner_id: string }>(), 'deck');
    const cards = check(
      await client.from('cards').select('id, author_id, image_key, image_state').eq('deck_id', deckId).not('image_key', 'is', null),
      'cards',
    ) as { id: string; author_id: string; image_key: string; image_state: string }[];
    const owner = deck.owner_id === me;
    const visible = cards.filter((c) => owner || c.author_id === me || c.image_state === 'approved');
    const urls: Record<string, string> = {};
    await Promise.all(visible.map(async (c) => void (urls[c.id] = await storage.readUrl(c.image_key))));
    return json({ urls, expiresInSeconds: 3600 });
  });
}
