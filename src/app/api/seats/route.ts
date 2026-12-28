import { adminClient, check, serviceClient, subjectOf, userClient } from '@/lib/server/backend';
import { body, handle, HttpError, json, uuid } from '@/lib/server/http';
import { hashSeatCode, newSeatCode } from '@/lib/server/seats';

async function ownedDeck(req: Request, deckId: string) {
  const { client, jwt } = userClient(req);
  const deck = check(await client.from('decks').select('id, owner_id').eq('id', deckId).maybeSingle<{ id: string; owner_id: string }>(), 'deck');
  if (deck.owner_id !== subjectOf(jwt)) throw new HttpError(403, 'not-owner');
  return { deck, client };
}

// Make seat cards: one code per child. Only the hash is kept, so codes are shown once.
export async function POST(req: Request) {
  return handle(async () => {
    const input = await body<{ deckId?: string; names?: string[] }>(req);
    const deckId = uuid(input.deckId, 'deckId');
    const names = (input.names ?? []).map((n) => String(n).trim()).filter(Boolean);
    if (!names.length || names.length > 60 || names.some((n) => [...n].length > 20)) throw new HttpError(400, 'bad-names');
    await ownedDeck(req, deckId);
    const rows = names.map((nickname) => ({ nickname, code: newSeatCode() }));
    const inserted = check(
      await serviceClient()
        .from('seats')
        .insert(rows.map((r) => ({ deck_id: deckId, nickname: r.nickname, code_hash: hashSeatCode(r.code) })))
        .select('id, nickname'),
      'seats',
    ) as { id: string; nickname: string }[];
    return json({ seats: inserted.map((s, i) => ({ id: s.id, nickname: s.nickname, code: rows[i].code })) });
  });
}

// A new code for a lost seat card. The old card stops working and its sessions end.
export async function PATCH(req: Request) {
  return handle(async () => {
    const input = await body<{ deckId?: string; seatId?: string }>(req);
    const deckId = uuid(input.deckId, 'deckId');
    const seatId = uuid(input.seatId, 'seatId');
    await ownedDeck(req, deckId);
    const db = serviceClient();
    const seat = check(
      await db.from('seats').select('id, nickname, user_id').eq('id', seatId).eq('deck_id', deckId).maybeSingle<{ id: string; nickname: string; user_id: string | null }>(),
      'seat',
    );
    const code = newSeatCode();
    check(await db.from('seats').update({ code_hash: hashSeatCode(code) }).eq('id', seat.id).select('id').maybeSingle(), 'seat');
    if (seat.user_id) await adminClient().revokeUserSessions({ userId: seat.user_id });
    return json({ seat: { id: seat.id, nickname: seat.nickname, code } });
  });
}
