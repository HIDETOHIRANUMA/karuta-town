import { randomUUID } from 'node:crypto';
import { adminClient, check, found, serviceClient, subjectOf, userClient } from '@/lib/server/backend';
import { LIMITS } from '@/lib/server/env';
import { body, handle, HttpError, json } from '@/lib/server/http';
import { addressOf, spend } from '@/lib/server/limits';
import { hashSeatCode, oneTimePassword } from '@/lib/server/seats';

// Someone opens a deck's invite link. Signed in, they join with their own account.
// Not signed in, they give a name and get a guest account for this deck alone.
export async function POST(req: Request) {
  return handle(async () => {
    const input = await body<{ code?: string; name?: string }>(req);
    const code = String(input.code ?? '').trim();
    const name = String(input.name ?? '').trim();
    if (!/^[A-Za-z0-9_-]{16}$/.test(code)) throw new HttpError(400, 'bad-code');
    if (!name || [...name].length > 20) throw new HttpError(400, 'bad-name');
    await spend(addressOf(req), 'join', LIMITS.joinPerIp);

    const db = serviceClient();
    const invite = found(await db.from('deck_invites').select('deck_id').eq('code_hash', hashSeatCode(code)).maybeSingle<{ deck_id: string }>(), 'invite');
    if (!invite) throw new HttpError(403, 'bad-code');
    const deck = check(await db.from('decks').select('id, is_open').eq('id', invite.deck_id).maybeSingle<{ id: string; is_open: boolean }>(), 'deck');
    if (!deck.is_open) throw new HttpError(403, 'closed');

    if (req.headers.get('authorization')) {
      const { client, jwt } = userClient(req);
      // A query as the user, so the backend checks the token before we trust its subject.
      const probe = await client.from('deck_members').select('deck_id').limit(1);
      if (probe.error && probe.status >= 400 && probe.status < 500) throw new HttpError(401, 'signed-out');
      check(probe, 'probe');
      const userId = subjectOf(jwt);
      const already = found(await db.from('deck_members').select('role').eq('deck_id', deck.id).eq('user_id', userId).maybeSingle(), 'member');
      if (!already) check(await db.from('deck_members').insert({ deck_id: deck.id, user_id: userId, role: 'writer', display_name: name }).select('user_id'), 'member');
      return json({ deckId: deck.id });
    }

    const email = `invite-${randomUUID()}@guests.karuta-town.invalid`;
    const password = oneTimePassword();
    const { data, error } = await adminClient().createUser({ email, password, name, data: { emailVerified: true } });
    if (error || !data.user) throw new HttpError(500, 'guest-user', error?.message);
    check(await db.from('deck_members').insert({ deck_id: deck.id, user_id: data.user.id, role: 'writer', display_name: name }).select('user_id'), 'member');
    return json({ deckId: deck.id, email, password, nickname: name });
  });
}
