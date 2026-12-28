import { check, subjectOf, userClient } from '@/lib/server/backend';
import { deleteDeckFully } from '@/lib/server/guests';
import { body, handle, HttpError, json, uuid } from '@/lib/server/http';

// Deleting a deck goes through the server, so the children's seat accounts go with it instead of
// staying behind in the user table. Its photos go with their cards.
export async function DELETE(req: Request) {
  return handle(async () => {
    const input = await body<{ deckId?: string }>(req);
    const deckId = uuid(input.deckId, 'deckId');
    const { client, jwt } = userClient(req);
    const deck = check(await client.from('decks').select('id, owner_id').eq('id', deckId).maybeSingle<{ id: string; owner_id: string }>(), 'deck');
    if (deck.owner_id !== subjectOf(jwt)) throw new HttpError(403, 'not-owner');
    return json(await deleteDeckFully(deck.id));
  });
}
