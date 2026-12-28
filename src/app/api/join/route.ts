import { adminClient, check, serviceClient } from '@/lib/server/backend';
import { LIMITS } from '@/lib/server/env';
import { body, clientAddress, handle, HttpError, json, uuid } from '@/lib/server/http';
import { hashSubject, spend } from '@/lib/server/limits';
import { oneTimePassword, seatCodeMatches, seatEmail } from '@/lib/server/seats';

// A child scans a seat card. The server checks the code, makes (or reuses) the seat's guest
// account, and hands the browser a one-time password to sign in with. No email, no typing.
export async function POST(req: Request) {
  return handle(async () => {
    const input = await body<{ seatId?: string; code?: string }>(req);
    const seatId = uuid(input.seatId, 'seatId');
    const code = String(input.code ?? '');
    await spend(`ip:${hashSubject(clientAddress(req))}`, 'join', LIMITS.joinPerIp);

    const db = serviceClient();
    const { data: seat } = await db
      .from('seats')
      .select('id, deck_id, nickname, code_hash, user_id')
      .eq('id', seatId)
      .maybeSingle<{ id: string; deck_id: string; nickname: string; code_hash: string; user_id: string | null }>();
    if (!seat || !seatCodeMatches(code, seat.code_hash)) throw new HttpError(403, 'bad-code');

    const admin = adminClient();
    const email = seatEmail(seat.id);
    const password = oneTimePassword();
    if (seat.user_id) {
      const { error } = await admin.setUserPassword({ userId: seat.user_id, newPassword: password });
      if (error) throw new HttpError(500, 'seat-user', error.message);
    } else {
      const { data, error } = await admin.createUser({ email, password, name: seat.nickname, data: { emailVerified: true } });
      if (error || !data.user) throw new HttpError(500, 'seat-user', error?.message);
      const userId = data.user.id;
      check(await db.from('deck_members').insert({ deck_id: seat.deck_id, user_id: userId, role: 'writer', display_name: seat.nickname }).select('user_id').maybeSingle(), 'member');
      check(await db.from('seats').update({ user_id: userId, joined_at: new Date().toISOString() }).eq('id', seat.id).select('id').maybeSingle(), 'seat');
    }
    return json({ deckId: seat.deck_id, nickname: seat.nickname, email, password });
  });
}
