import { serviceClient } from '@/lib/server/backend';
import { LIMITS } from '@/lib/server/env';
import { body, clientAddress, handle, HttpError, json } from '@/lib/server/http';
import { hashSubject, spend } from '@/lib/server/limits';
import { hashSeatCode } from '@/lib/server/seats';

// What an invite link leads to (deck name and place), so the page can say what you are joining.
export async function POST(req: Request) {
  return handle(async () => {
    const { code } = await body<{ code?: string }>(req);
    if (!/^[A-Za-z0-9_-]{16}$/.test(String(code ?? ''))) throw new HttpError(400, 'bad-code');
    await spend(`ip:${hashSubject(clientAddress(req))}`, 'join', LIMITS.joinPerIp);
    const db = serviceClient();
    const { data: invite } = await db.from('deck_invites').select('deck_id').eq('code_hash', hashSeatCode(String(code))).maybeSingle<{ deck_id: string }>();
    if (!invite) throw new HttpError(403, 'bad-code');
    const { data: deck } = await db.from('decks').select('title, place, lang, is_open').eq('id', invite.deck_id).maybeSingle<{ title: string; place: string; lang: string; is_open: boolean }>();
    if (!deck) throw new HttpError(403, 'bad-code');
    return json({ title: deck.title, place: deck.place, lang: deck.lang, open: deck.is_open });
  });
}
