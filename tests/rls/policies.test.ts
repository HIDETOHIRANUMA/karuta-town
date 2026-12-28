// Row level security and trigger rules, tested on a plain Postgres 17 with a small stand-in
// for Amplify's auth schema (emulate-amplify.sql). Run with:
//   RLS_DATABASE_URL=postgres://postgres:pw@127.0.0.1:55432/postgres npx vitest run tests/rls
// CI runs them on every push (.github/workflows/ci.yml).

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const url = process.env.RLS_DATABASE_URL;
const root = join(__dirname, '..', '..');
const dbName = `kt_rls_${process.pid}`;

let admin: pg.Client;
let dbUrl: string;

type Who = 'teacher' | 'mei' | 'riku' | 'kai' | 'outsider' | 'server' | 'anon';
const ids: Record<string, string> = { teacher: 'u_teacher', mei: 'u_mei', riku: 'u_riku', kai: 'u_kai', outsider: 'u_out' };

async function as<T>(who: Who, fn: (c: pg.Client) => Promise<T>): Promise<T> {
  const c = new pg.Client({ connectionString: dbUrl });
  await c.connect();
  try {
    await c.query('begin');
    if (who === 'server') {
      await c.query('set local role service_role');
      // On the deployed backend a signed call has a subject as well: the role it was signed with.
      await c.query(`select set_config('request.jwt.claim.sub', 'arn:aws:sts::123456789012:assumed-role/karuta-town/app', true)`);
    }
    else if (who === 'anon') await c.query('set local role anon');
    else {
      await c.query('set local role authenticated');
      await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [ids[who]]);
    }
    const out = await fn(c);
    await c.query('commit');
    return out;
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw e;
  } finally {
    await c.end();
  }
}

async function code(p: Promise<unknown>): Promise<string> {
  try {
    await p;
    return 'ok';
  } catch (e) {
    return (e as { code?: string }).code ?? 'error';
  }
}

let deckId = '';

describe.skipIf(!url)('database rules', () => {
  beforeAll(async () => {
    admin = new pg.Client({ connectionString: url });
    await admin.connect();
    await admin.query(`create database ${dbName}`);
    const u = new URL(url!);
    u.pathname = `/${dbName}`;
    dbUrl = u.toString();
    const setup = new pg.Client({ connectionString: dbUrl });
    await setup.connect();
    await setup.query(readFileSync(join(__dirname, 'emulate-amplify.sql'), 'utf8'));
    for (const f of readdirSync(join(root, 'migrations')).sort()) {
      await setup.query(readFileSync(join(root, 'migrations', f), 'utf8'));
    }
    // No blanket grants for the stand-in service role: it gets only what the migration grants,
    // so a missing grant fails here before it fails on the deployed backend.
    for (const [name, id] of Object.entries(ids)) {
      await setup.query('insert into auth."user" (id, email, name) values ($1, $2, $3)', [id, `${name}@example.com`, name]);
    }
    await setup.end();

    deckId = await as('teacher', async (c) => {
      const r = await c.query(`select public.create_deck('風峰町のかるた', '風峰町', 'ja', 'aoi', 'たなか先生') as id`);
      return r.rows[0].id as string;
    });
    // The server adds the two children after checking their seat codes.
    await as('server', async (c) => {
      await c.query(`insert into public.deck_members (deck_id, user_id, role, display_name) values ($1, 'u_mei', 'writer', 'めい'), ($1, 'u_riku', 'writer', 'りく')`, [deckId]);
    });
  });

  afterAll(async () => {
    if (!admin) return;
    await admin.query(`drop database if exists ${dbName} with (force)`);
    await admin.end();
  });

  it('lets a member claim a letter, once per deck', async () => {
    expect(await code(as('mei', (c) => c.query(`insert into public.cards (deck_id, letter) values ($1, 'み')`, [deckId])))).toBe('ok');
    expect(await code(as('riku', (c) => c.query(`insert into public.cards (deck_id, letter) values ($1, 'み')`, [deckId])))).toBe('23505');
  });

  it('refuses a letter that is not in the deck', async () => {
    expect(await code(as('riku', (c) => c.query(`insert into public.cards (deck_id, letter) values ($1, 'X')`, [deckId])))).toBe('23514');
    expect(await code(as('riku', (c) => c.query(`insert into public.cards (deck_id, letter) values ($1, 'を')`, [deckId])))).toBe('23514');
  });

  it('caps how many cards one writer holds', async () => {
    expect(await code(as('mei', (c) => c.query(`insert into public.cards (deck_id, letter) values ($1, 'か')`, [deckId])))).toBe('ok');
    expect(await code(as('mei', (c) => c.query(`insert into public.cards (deck_id, letter) values ($1, 'さ')`, [deckId])))).toBe('23514');
  });

  it('gives two simultaneous claims of one letter to exactly one child', async () => {
    const results = await Promise.all([
      code(as('riku', (c) => c.query(`insert into public.cards (deck_id, letter) values ($1, 'た')`, [deckId]))),
      code(as('outsider', (c) => c.query(`insert into public.cards (deck_id, letter) values ($1, 'た')`, [deckId]))),
      code(as('teacher', (c) => c.query(`insert into public.cards (deck_id, letter) values ($1, 'た')`, [deckId]))),
    ]);
    expect(results.filter((r) => r === 'ok')).toHaveLength(1);
  });

  it('hides a deck from people outside it', async () => {
    const rows = await as('outsider', async (c) => ({
      decks: (await c.query('select id from public.decks')).rowCount,
      cards: (await c.query('select id from public.cards')).rowCount,
      members: (await c.query('select user_id from public.deck_members')).rowCount,
      readings: (await c.query('select id from public.readings')).rowCount,
    }));
    expect(rows).toEqual({ decks: 0, cards: 0, members: 0, readings: 0 });
    // To an outsider the deck does not exist: the claim fails the same way as for a made-up deck id.
    expect(await code(as('outsider', (c) => c.query(`insert into public.cards (deck_id, letter) values ($1, 'あ')`, [deckId])))).toBe('23503');
    expect(await code(as('outsider', (c) => c.query(`insert into public.cards (deck_id, letter) values (gen_random_uuid(), 'あ')`)))).toBe('23503');
  });

  it('holds the per-writer cap when one child taps three letters at once', async () => {
    await as('server', (c) => c.query(`insert into public.deck_members (deck_id, user_id, role, display_name) values ($1, 'u_kai', 'writer', 'かい')`, [deckId]));
    const results = await Promise.all(['ら', 'り', 'る'].map((l) =>
      code(as('kai', (c) => c.query(`insert into public.cards (deck_id, letter) values ($1, $2)`, [deckId, l]))),
    ));
    expect(results.filter((r) => r === 'ok')).toHaveLength(2);
    expect(results.filter((r) => r === '23514')).toHaveLength(1);
  });

  it('lets members see each other on the claim board', async () => {
    const names = await as('riku', async (c) => (await c.query('select display_name from public.deck_members order by display_name')).rows.map((r) => r.display_name));
    expect(names).toEqual(['かい', 'たなか先生', 'めい', 'りく'].sort());
  });

  it('lets a writer edit their own card but not approve it', async () => {
    expect(await code(as('mei', (c) => c.query(`update public.cards set text = '水上の 橋をわたれば 学校だ', yomi = 'みなかみの はしをわたれば がっこうだ' where deck_id = $1 and letter = 'み'`, [deckId])))).toBe('ok');
    expect(await code(as('mei', (c) => c.query(`update public.cards set approved_at = now() where deck_id = $1 and letter = 'み'`, [deckId])))).toBe('42501');
    const touched = await as('riku', async (c) => (await c.query(`update public.cards set text = 'いたずら' where deck_id = $1 and letter = 'み'`, [deckId])).rowCount);
    expect(touched).toBe(0);
    const written = await as('teacher', async (c) => (await c.query(`select written_at is not null as w from public.cards where deck_id = $1 and letter = 'み'`, [deckId])).rows[0].w);
    expect(written).toBe(true);
  });

  it('sends an approved card back to the owner when its writer edits it', async () => {
    expect(await code(as('teacher', (c) => c.query(`update public.cards set approved_at = now() where deck_id = $1 and letter = 'み'`, [deckId])))).toBe('ok');
    await as('mei', (c) => c.query(`update public.cards set text = '水上の 橋をわたって 学校へ' where deck_id = $1 and letter = 'み'`, [deckId]));
    const approved = async () => (await as('teacher', async (c) => (await c.query(`select approved_at from public.cards where deck_id = $1 and letter = 'み'`, [deckId])).rows[0].approved_at)) !== null;
    expect(await approved()).toBe(false);
    // The name printed on the card is part of what the owner approved.
    const approve = () => as('teacher', (c) => c.query(`update public.cards set approved_at = now() where deck_id = $1 and letter = 'み'`, [deckId]));
    const rename = (who: Who, name: string) => as(who, (c) => c.query(`update public.cards set pen_name = $2 where deck_id = $1 and letter = 'み'`, [deckId, name]));
    await approve();
    await rename('mei', 'こうちょうせんせい');
    expect(await approved()).toBe(false);
    await approve();
    await rename('mei', 'こうちょうせんせい');
    expect(await approved()).toBe(true);
    await rename('teacher', 'めい（4年）');
    expect(await approved()).toBe(true);
  });

  it('lets only the server put a photo on a card, and only the owner approve it', async () => {
    const setState = (state: string) => (c: pg.Client) => c.query(`update public.cards set photo_state = $2 where deck_id = $1 and letter = 'み'`, [deckId, state]);
    // There is nothing to approve yet.
    expect(await code(as('teacher', setState('approved')))).toBe('42501');
    const cardId = await as('server', async (c) => (await c.query(`select id from public.cards where deck_id = $1 and letter = 'み'`, [deckId])).rows[0].id as string);
    expect(await code(as('mei', (c) => c.query(`insert into public.photos (card_id, jpeg) values ($1, repeat('A', 400))`, [cardId])))).toBe('42501');
    await as('server', async (c) => {
      const photo = (await c.query(`insert into public.photos (card_id, jpeg) values ($1, repeat('A', 400)) returning id`, [cardId])).rows[0].id;
      await c.query(`update public.cards set photo_id = $2, photo_state = 'waiting' where id = $1`, [cardId, photo]);
    });
    expect(await code(as('mei', setState('approved')))).toBe('42501');
    expect(await code(as('teacher', setState('waiting')))).toBe('ok');
    expect(await code(as('teacher', setState('none')))).toBe('42501');
    expect(await code(as('teacher', setState('approved')))).toBe('ok');
    // photo_id has no grant at all for signed-in users, and nobody but the server reads the file.
    expect(await code(as('teacher', (c) => c.query(`update public.cards set photo_id = null where id = $1`, [cardId])))).toBe('42501');
    expect(await code(as('teacher', (c) => c.query('select jpeg from public.photos')))).toBe('42501');
  });

  it('keeps one photo per card and drops it with the card', async () => {
    const photos = (id: string) => as('server', async (c) => (await c.query(`select count(*)::int as n from public.photos where card_id = $1`, [id])).rows[0].n as number);
    const id = await as('server', async (c) => {
      const card = (await c.query(`insert into public.cards (deck_id, letter, author_id) values ($1, 'ろ', 'u_mei') returning id`, [deckId])).rows[0].id as string;
      await c.query(`insert into public.photos (card_id, jpeg) values ($1, repeat('B', 400))`, [card]);
      return card;
    });
    expect(await code(as('server', (c) => c.query(`insert into public.photos (card_id, jpeg) values ($1, repeat('C', 400))`, [id])))).toBe('23505');
    expect(await photos(id)).toBe(1);
    await as('server', (c) => c.query(`delete from public.cards where id = $1`, [id]));
    expect(await photos(id)).toBe(0);
  });

  it('gives a deck only the voices that speak its language', async () => {
    const make = (lang: string, voice: string) => code(as('teacher', (c) => c.query(`select public.create_deck('x', '', $1, $2, 'x')`, [lang, voice])));
    expect(await make('en', 'aoi')).toBe('23514');
    expect(await make('ja', 'martha')).toBe('23514');
    expect(await make('en', 'nobody')).toBe('23514');
  });

  it('keeps a Japanese card to 60 characters', async () => {
    const long = 'み'.repeat(61);
    expect(await code(as('mei', (c) => c.query(`update public.cards set text = $2 where deck_id = $1 and letter = 'み'`, [deckId, long])))).toBe('23514');
  });

  it('never moves a card to another letter', async () => {
    expect(await code(as('teacher', (c) => c.query(`update public.cards set text = text where deck_id = $1 and letter = 'み' returning id`, [deckId])))).toBe('ok');
    expect(await code(as('server', (c) => c.query(`update public.cards set letter = 'む' where deck_id = $1 and letter = 'み'`, [deckId])))).toBe('42501');
  });

  it('keeps the reading book to members, in kana for a Japanese deck', async () => {
    expect(await code(as('mei', (c) => c.query(`insert into public.readings (deck_id, surface, reading) values ($1, '水上', 'みなかみ')`, [deckId])))).toBe('ok');
    expect(await code(as('mei', (c) => c.query(`insert into public.readings (deck_id, surface, reading) values ($1, '風峰', 'kazamine')`, [deckId])))).toBe('23514');
    expect(await code(as('outsider', (c) => c.query(`insert into public.readings (deck_id, surface, reading) values ($1, '鷺ノ森', 'さぎのもり')`, [deckId])))).toBe('42501');
    const gone = await as('riku', async (c) => (await c.query(`delete from public.readings where deck_id = $1`, [deckId])).rowCount);
    expect(gone).toBe(0);
    const ownerGone = await as('teacher', async (c) => (await c.query(`delete from public.readings where deck_id = $1 and surface = '水上'`, [deckId])).rowCount);
    expect(ownerGone).toBe(1);
  });

  it('shows seats only to the owner, and never their code hashes', async () => {
    const hash = 'a'.repeat(64);
    expect(await code(as('teacher', (c) => c.query(`insert into public.seats (deck_id, nickname, code_hash) values ($1, 'そうた', $2)`, [deckId, hash])))).toBe('ok');
    expect(await as('mei', async (c) => (await c.query('select id from public.seats')).rowCount)).toBe(0);
    expect(await code(as('teacher', (c) => c.query('select code_hash from public.seats')))).toBe('42501');
  });

  it('keeps server bookkeeping away from users and anon away from everything', async () => {
    expect(await code(as('teacher', (c) => c.query('select key from public.voice_clips')))).toBe('42501');
    expect(await code(as('mei', (c) => c.query(`insert into public.usage_counters (subject, kind, period) values ('x', 'voice', 'd')`)))).toBe('42501');
    expect(await code(as('anon', (c) => c.query('select id from public.decks')))).toBe('42501');
    expect(await code(as('anon', (c) => c.query(`select public.create_deck('x', '', 'ja', 'aoi', 'x')`)))).toBe('42501');
  });

  it('counts usage for the server only, and stops at the limit', async () => {
    const bump = () => as('server', async (c) => (await c.query(`select public.bump_usage('t', 'voice', '2026-12-28', 2) as ok`)).rows[0].ok);
    expect([await bump(), await bump(), await bump()]).toEqual([true, true, false]);
    const spend = (ms: number) => as('server', async (c) => (await c.query(`select public.bump_usage('all', 'voice-ms', '2026-12', 5000, $1) as ok`, [ms])).rows[0].ok);
    expect([await spend(2600), await spend(2400), await spend(1)]).toEqual([true, true, false]);
    expect(await code(as('teacher', (c) => c.query(`select public.bump_usage('t', 'voice', '2026-12-28', 99)`)))).toBe('42501');
    expect(await code(as('anon', (c) => c.query(`select public.bump_usage('t', 'voice', '2026-12-28', 99)`)))).toBe('42501');
  });

  it('gives a public deck a random share slug and takes it away again', async () => {
    const slug = await as('teacher', async (c) => (await c.query(`update public.decks set is_public = true where id = $1 returning share_slug`, [deckId])).rows[0].share_slug);
    expect(slug).toMatch(/^[0-9a-f]{16}$/);
    const after = await as('teacher', async (c) => (await c.query(`update public.decks set is_public = false where id = $1 returning share_slug`, [deckId])).rows[0].share_slug);
    expect(after).toBeNull();
    expect(await code(as('mei', (c) => c.query(`update public.decks set is_public = true where id = $1`, [deckId])))).toBe('ok');
    const stillPrivate = await as('teacher', async (c) => (await c.query(`select is_public from public.decks where id = $1`, [deckId])).rows[0].is_public);
    expect(stillPrivate).toBe(false);
  });

  it('lets the server seed a sandbox deck whose sample cards belong to the town', async () => {
    const sandbox = await as('server', async (c) => {
      const d = (await c.query(
        `insert into public.decks (owner_id, title, place, lang, letter_set, voice, is_sandbox, cards_per_writer)
         values ('u_kai', 'Maple Hollow Karuta', 'Maple Hollow', 'en', 'az26', 'martha', true, 3) returning id`,
      )).rows[0].id as string;
      await c.query(
        `insert into public.deck_members (deck_id, user_id, role, display_name) values ($1, 'u_kai', 'owner', 'Guest'), ($1, 'u_riku', 'writer', 'Maple Hollow folks')`,
        [d],
      );
      await c.query(`insert into public.readings (deck_id, surface, reading, added_by) values ($1, 'Cairo', 'Kay ro', 'u_riku')`, [d]);
      // Four cards by one writer, already approved: the cap and the approval rules are for users.
      await c.query(
        `insert into public.cards (deck_id, letter, author_id, pen_name, text, approved_at)
         select $1, l, 'u_riku', 'Mia', 'Houston Street at dawn', now() from unnest(array['H','B','C','M']) as l`,
        [d],
      );
      return d;
    });
    const seen = await as('kai', async (c) => (await c.query(`select letter, approved_at is not null as ok, written_at is not null as written from public.cards where deck_id = $1 order by letter`, [sandbox])).rows);
    expect(seen).toEqual(['B', 'C', 'H', 'M'].map((letter) => ({ letter, ok: true, written: true })));
    // The visitor owns the deck, so they are not held to three cards.
    expect(await code(as('kai', (c) => c.query(`insert into public.cards (deck_id, letter) values ($1, 'K')`, [sandbox])))).toBe('ok');
    expect(await code(as('kai', (c) => c.query(`update public.readings set reading = 'Ky ro' where deck_id = $1 and surface = 'Cairo'`, [sandbox])))).toBe('ok');
    expect((await as('mei', (c) => c.query(`select id from public.cards where deck_id = $1`, [sandbox]))).rowCount).toBe(0);
    // The server keeps the clips it voiced, and deletes the whole deck at cleanup time.
    expect(await code(as('server', (c) => c.query(`insert into public.voice_clips (key, voice, audio, starts_ms, duration_ms, cpu_ms) values (repeat('e', 64), 'martha', 'SUQz', '{60,410}', 900, 1200)`)))).toBe('ok');
    expect((await as('server', (c) => c.query(`update public.voice_clips set last_used = current_date where key = repeat('e', 64) and last_used = current_date`))).rowCount).toBe(1);
    expect(await code(as('server', (c) => c.query(`insert into public.seats (deck_id, nickname, code_hash) values ($1, 'Sam', repeat('c', 64))`, [sandbox])))).toBe('ok');
    expect(await code(as('server', (c) => c.query(
      `insert into public.deck_invites (deck_id, code_hash) values ($1, repeat('d', 64))
       on conflict (deck_id) do update set code_hash = excluded.code_hash, created_at = now()`, [sandbox])))).toBe('ok');
    const left = await as('server', async (c) => {
      await c.query(`delete from public.decks where id = $1`, [sandbox]);
      return (await c.query(`select (select count(*) from public.cards where deck_id = $1)::int + (select count(*) from public.seats where deck_id = $1)::int + (select count(*) from public.deck_members where deck_id = $1)::int as n`, [sandbox])).rows[0].n;
    });
    expect(left).toBe(0);
  });
});
