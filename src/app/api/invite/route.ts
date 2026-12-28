import { randomBytes } from 'node:crypto';
import { check, serviceClient, subjectOf, userClient } from '@/lib/server/backend';
import { body, handle, HttpError, json, uuid } from '@/lib/server/http';
import { hashSeatCode } from '@/lib/server/seats';

// One link per deck for grown-ups (neighbours, parents). Making a new one retires the old.
export async function POST(req: Request) {
  return handle(async () => {
    const input = await body<{ deckId?: string }>(req);
    const deckId = uuid(input.deckId, 'deckId');
    const { client, jwt } = userClient(req);
    const deck = check(await client.from('decks').select('id, owner_id').eq('id', deckId).maybeSingle<{ id: string; owner_id: string }>(), 'deck');
    if (deck.owner_id !== subjectOf(jwt)) throw new HttpError(403, 'not-owner');
    const code = randomBytes(12).toString('base64url');
    check(
      await serviceClient().from('deck_invites').upsert({ deck_id: deck.id, code_hash: hashSeatCode(code), created_at: new Date().toISOString() }).select('deck_id'),
      'invite',
    );
    return json({ code });
  });
}

export async function DELETE(req: Request) {
  return handle(async () => {
    const input = await body<{ deckId?: string }>(req);
    const deckId = uuid(input.deckId, 'deckId');
    const { client } = userClient(req);
    // RLS lets only the owner delete the invite row.
    check(await client.from('deck_invites').delete().eq('deck_id', deckId).select('deck_id'), 'invite');
    return json({ ok: true });
  });
}
