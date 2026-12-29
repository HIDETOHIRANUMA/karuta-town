import { randomUUID } from 'node:crypto';
import { SAMPLE_DECKS } from '@/content/sample-decks';
import { adminClient, check, serviceClient } from '@/lib/server/backend';
import { LIMITS } from '@/lib/server/env';
import { body, handle, HttpError, json } from '@/lib/server/http';
import { laps } from '@/lib/server/laps';
import { addressOf, spend } from '@/lib/server/limits';
import { oneTimePassword, sandboxEmail } from '@/lib/server/seats';

// A sandbox deck for anyone who wants to try the real thing (judges included): a guest owner,
// a made-up town with most cards written, and one place name the voice still gets wrong.
// The cleanup job deletes it, and both guests, three days later.
export async function POST(req: Request) {
  return handle(async () => {
    const { lap, header } = laps();
    const input = await body<{ lang?: string }>(req).catch(() => ({}) as { lang?: string });
    const sample = input.lang === 'ja' ? SAMPLE_DECKS.kazamine : SAMPLE_DECKS['maple-hollow'];
    await spend(addressOf(req), 'sandbox', LIMITS.sandboxPerIp);
    await spend('all', 'sandbox', LIMITS.sandboxAll);
    lap('limits');

    const name = sample.lang === 'ja' ? 'ゲスト' : 'Guest';
    const townName = sample.lang === 'ja' ? `${sample.place}のみなさん` : `${sample.place} folks`;
    const email = sandboxEmail(randomUUID());
    const password = oneTimePassword();
    const admin = adminClient();
    // The sample cards belong to "the town", a second guest with no password, so the visitor's
    // board shows them as someone else's and the visitor's own letters stand out.
    const [guest, town] = await Promise.all([
      admin.createUser({ email, password, name, data: { emailVerified: true } }),
      admin.createUser({ email: sandboxEmail(randomUUID()), name: townName, data: { emailVerified: true } }),
    ]);
    if (!guest.data?.user || !town.data?.user) throw new HttpError(500, 'sandbox-user', (guest.error ?? town.error)?.message);
    const owner = guest.data.user.id;
    const townId = town.data.user.id;
    lap('guests');

    const db = serviceClient();
    const deck = check(
      await db
        .from('decks')
        .insert({
          owner_id: owner,
          title: sample.title,
          place: sample.place,
          lang: sample.lang,
          letter_set: sample.lang === 'ja' ? 'kana44' : 'az26',
          voice: sample.voice,
          is_sandbox: true,
          cards_per_writer: 3,
        })
        .select('id')
        .single<{ id: string }>(),
      'deck',
    );
    lap('deck');
    // One after the other these three take 0.1 s. Side by side they took three seconds whenever
    // the backend had slept long.
    const now = new Date().toISOString();
    check(
      await db
        .from('deck_members')
        .insert([
          { deck_id: deck.id, user_id: owner, role: 'owner', display_name: name },
          { deck_id: deck.id, user_id: townId, role: 'writer', display_name: townName },
        ])
        .select('user_id'),
      'member',
    );
    check(await db.from('readings').insert(sample.readings.map((r) => ({ deck_id: deck.id, surface: r.surface, reading: r.reading, added_by: townId }))).select('id'), 'readings');
    check(
      await db
        .from('cards')
        .insert(sample.cards.map((c) => ({ deck_id: deck.id, letter: c.letter, author_id: townId, pen_name: c.penName, text: c.text, yomi: c.yomi ?? '', approved_at: now })))
        .select('id'),
      'cards',
    );
    lap('cards');
    return json({ deckId: deck.id, email, password }, { headers: header() });
  });
}
