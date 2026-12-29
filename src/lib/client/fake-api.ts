'use client';

// An in-memory backend with the two sample towns, for design work and screenshots before the
// real backend exists (KT_FAKE_BACKEND=1). It keeps the same rules the database keeps, in the
// small: one author per letter, a per-writer cap, approval by the owner only.

import { KAZAMINE, MAPLE_HOLLOW, type SampleDeck } from '@/content/sample-decks';
import { LETTER_SETS } from '@/lib/kana';
import type { Lang } from '@/lib/reading-book';
import { makeSeatCode } from '@/lib/seat-code';
import type { Card, Deck, Member, Reading } from '@/lib/types';
import { ApiError, type Api, type DeckWithRole, type GuestLogin, type Me, type NewSeat, type Seat } from './api';

type State = {
  me: string | null;
  users: Record<string, { name: string; email: string }>;
  decks: Deck[];
  members: Member[];
  cards: Card[];
  readings: Reading[];
  seats: (Seat & { deck_id: string; code: string })[];
  invites: Record<string, string>;
  photos: Record<string, string>;
};

const KEY = 'kt_fake_state_v2';
let n = 0;
const id = (p: string) => `${p}-${Date.now().toString(36)}-${(n++).toString(36)}`;
const seatCode = () => makeSeatCode((below) => Math.floor(Math.random() * below));
const inviteCode = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[b % 64]).join('');
/** 16 hex characters, like the slug the database makes for a public deck. */
const shareSlug = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
const uuidish = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms));

function seedDeck(st: State, sample: SampleDeck, ownerId: string, ownerName: string, extra: { letter: string; who: string; text?: string }[], fixedId?: string) {
  const deckId = fixedId ?? uuidish();
  st.decks.push({
    id: deckId,
    owner_id: ownerId,
    title: sample.title,
    place: sample.place,
    lang: sample.lang,
    letter_set: sample.lang === 'ja' ? 'kana44' : 'az26',
    voice: sample.voice,
    pace: 'slow',
    card_face: 'mincho',
    cards_per_writer: 2,
    is_open: true,
    is_public: false,
    share_slug: null,
    is_sandbox: true,
    created_at: now(),
  });
  st.members.push({ deck_id: deckId, user_id: ownerId, role: 'owner', display_name: ownerName });
  const writer = (name: string) => {
    const uid = `u_${sample.key}_${name}`;
    if (!st.users[uid]) st.users[uid] = { name, email: `${uid}@seats.karuta-town.invalid` };
    if (!st.members.some((m) => m.deck_id === deckId && m.user_id === uid)) st.members.push({ deck_id: deckId, user_id: uid, role: 'writer', display_name: name });
    return uid;
  };
  sample.cards.forEach((c, i) => {
    const uid = writer(c.penName);
    st.cards.push({
      id: uuidish(),
      deck_id: deckId,
      letter: c.letter,
      author_id: uid,
      pen_name: c.penName,
      text: c.text,
      yomi: c.yomi ?? '',
      written_at: now(),
      // The last two wait for the teacher, so the review page has something on it.
      approved_at: i < sample.cards.length - 2 ? now() : null,
      photo_id: null,
      photo_state: 'none',
      updated_at: now(),
    });
  });
  for (const e of extra) {
    const uid = writer(e.who);
    st.cards.push({
      id: uuidish(), deck_id: deckId, letter: e.letter, author_id: uid, pen_name: e.who, text: e.text ?? '', yomi: '',
      written_at: e.text ? now() : null, approved_at: null, photo_id: null, photo_state: 'none', updated_at: now(),
    });
  }
  sample.readings.forEach((r) => st.readings.push({ id: uuidish(), deck_id: deckId, surface: r.surface, reading: r.reading, added_by: ownerId }));
  return deckId;
}

function seed(): State {
  const st: State = {
    me: 'u_owner',
    users: { u_owner: { name: document.documentElement.lang === 'ja' ? 'たなか先生' : 'Ms. Tanaka', email: 'teacher@example.com' } },
    decks: [], members: [], cards: [], readings: [], seats: [], invites: {}, photos: {},
  };
  const ja = seedDeck(st, KAZAMINE, 'u_owner', 'たなか先生', [
    { letter: 'は', who: 'めい' },
    { letter: 'の', who: 'りく' },
    { letter: 'に', who: 'こはる' },
  ], 'demo-kazamine');
  seedDeck(st, MAPLE_HOLLOW, 'u_owner', 'Ms. Tanaka', [{ letter: 'S', who: 'Leo' }], 'demo-maple-hollow');
  ['めい', 'りく', 'あおい', 'ゆうと', 'こはる', 'そうた'].forEach((nickname, i) =>
    st.seats.push({ id: uuidish(), deck_id: ja, nickname, user_id: i < 4 ? `u_kazamine_${nickname}` : null, joined_at: i < 4 ? now() : null, code: 'k7m2p9qx' }),
  );
  return st;
}

export function createFakeApi(): Api {
  let st: State;
  try {
    st = JSON.parse(localStorage.getItem(KEY) ?? '') as State;
  } catch {
    st = seed();
  }
  const as = new URLSearchParams(location.search).get('fakeAs');
  if (as) st.me = as === 'none' ? null : as;
  const save = () => localStorage.setItem(KEY, JSON.stringify(st));
  save();

  const meId = () => {
    if (!st.me) throw new ApiError('signed-out');
    return st.me;
  };
  const memberOf = (deckId: string) => {
    const m = st.members.find((x) => x.deck_id === deckId && x.user_id === meId());
    if (!m) throw new ApiError('not-member');
    return m;
  };
  const deckOf = (deckId: string) => {
    memberOf(deckId);
    const d = st.decks.find((x) => x.id === deckId);
    if (!d) throw new ApiError('not-found');
    return d;
  };
  const isOwner = (deckId: string) => deckOf(deckId).owner_id === meId();
  const cardOf = (cardId: string) => {
    const c = st.cards.find((x) => x.id === cardId);
    if (!c) throw new ApiError('not-found');
    deckOf(c.deck_id);
    return c;
  };
  const guestLogin = (deckId: string, nickname: string): GuestLogin => {
    const uid = id('u_guest');
    st.users[uid] = { name: nickname, email: `${uid}@guests.karuta-town.invalid` };
    return { deckId, email: st.users[uid].email, password: uid, nickname };
  };

  const api: Api = {
    async me(): Promise<Me | null> {
      await wait(30);
      if (!st.me) return null;
      const u = st.users[st.me] ?? { name: st.me, email: '' };
      return { id: st.me, name: u.name, email: u.email, guest: u.email.endsWith('.invalid') };
    },
    async signIn(email) {
      await wait();
      const found = Object.entries(st.users).find(([, u]) => u.email === email);
      if (!found) throw new ApiError('auth', 'INVALID_EMAIL_OR_PASSWORD');
      st.me = found[0];
      save();
    },
    async signUp(email, _password, name) {
      await wait();
      const uid = id('u');
      st.users[uid] = { name, email };
      st.me = uid;
      save();
      return { signedIn: true };
    },
    async signOut() {
      st.me = null;
      save();
    },

    async myDecks(): Promise<DeckWithRole[]> {
      await wait();
      const mine = st.members.filter((m) => m.user_id === meId());
      return st.decks
        .filter((d) => mine.some((m) => m.deck_id === d.id))
        .map((d) => ({ ...d, role: d.owner_id === st.me ? 'owner' : 'writer' }));
    },
    async createDeck(input) {
      await wait();
      const deckId = uuidish();
      st.decks.unshift({
        id: deckId, owner_id: meId(), title: input.title, place: input.place, lang: input.lang,
        letter_set: input.lang === 'ja' ? 'kana44' : 'az26', voice: input.voice, pace: 'slow', card_face: 'mincho',
        cards_per_writer: 2, is_open: true, is_public: false, share_slug: null, is_sandbox: false, created_at: now(),
      });
      st.members.push({ deck_id: deckId, user_id: meId(), role: 'owner', display_name: input.displayName });
      save();
      return deckId;
    },
    async deck(deckId) {
      await wait(40);
      return { ...deckOf(deckId) };
    },
    async updateDeck(deckId, patch) {
      await wait();
      if (!isOwner(deckId)) throw new ApiError('not-member');
      const d = deckOf(deckId);
      Object.assign(d, patch);
      if (patch.is_public === true && !d.share_slug) d.share_slug = shareSlug();
      if (patch.is_public === false) d.share_slug = null;
      save();
      return { ...d };
    },
    async deleteDeck(deckId) {
      if (!isOwner(deckId)) throw new ApiError('not-member');
      st.decks = st.decks.filter((d) => d.id !== deckId);
      st.cards = st.cards.filter((c) => c.deck_id !== deckId);
      st.members = st.members.filter((m) => m.deck_id !== deckId);
      save();
    },

    async board(deckId) {
      return { deck: await api.deck(deckId), cards: await api.cards(deckId), members: await api.members(deckId), readings: await api.readings(deckId) };
    },
    async members(deckId) {
      deckOf(deckId);
      return st.members.filter((m) => m.deck_id === deckId).map((m) => ({ ...m }));
    },
    async cards(deckId) {
      await wait(40);
      deckOf(deckId);
      return st.cards.filter((c) => c.deck_id === deckId).map((c) => ({ ...c }));
    },
    async claim(deckId, letter) {
      await wait();
      const d = deckOf(deckId);
      if (!LETTER_SETS[d.letter_set].includes(letter)) throw new ApiError('bad-input');
      if (st.cards.some((c) => c.deck_id === deckId && c.letter === letter)) throw new ApiError('taken');
      const owner = d.owner_id === meId();
      if (!d.is_open && !owner) throw new ApiError('closed');
      const held = st.cards.filter((c) => c.deck_id === deckId && c.author_id === meId()).length;
      if (!owner && held >= d.cards_per_writer) throw new ApiError('limit');
      const card: Card = {
        id: uuidish(), deck_id: deckId, letter, author_id: meId(), pen_name: null, text: '', yomi: '',
        written_at: null, approved_at: null, photo_id: null, photo_state: 'none', updated_at: now(),
      };
      st.cards.push(card);
      save();
      return { ...card };
    },
    async saveCard(cardId, patch) {
      await wait();
      const c = cardOf(cardId);
      if (c.author_id !== meId() && !isOwner(c.deck_id)) throw new ApiError('not-member');
      const max = deckOf(c.deck_id).lang === 'ja' ? 60 : 90;
      if ((patch.text ?? c.text).length > max) throw new ApiError('bad-input');
      const changed = (['text', 'yomi', 'pen_name'] as const).some((k) => patch[k] !== undefined && patch[k] !== c[k]);
      Object.assign(c, patch, { updated_at: now() });
      if (changed && !isOwner(c.deck_id)) c.approved_at = null;
      if (c.text.trim() && !c.written_at) c.written_at = now();
      save();
      return { ...c };
    },
    async releaseCard(cardId) {
      const c = cardOf(cardId);
      if (!(c.author_id === meId() && !c.approved_at) && !isOwner(c.deck_id)) throw new ApiError('not-member');
      st.cards = st.cards.filter((x) => x.id !== cardId);
      save();
    },
    async approveCard(cardId, approved) {
      await wait();
      const c = cardOf(cardId);
      if (!isOwner(c.deck_id)) throw new ApiError('not-member');
      c.approved_at = approved ? now() : null;
      save();
    },
    async decidePhoto(cardId, ok) {
      const c = cardOf(cardId);
      if (!isOwner(c.deck_id)) throw new ApiError('not-member');
      c.photo_state = ok ? 'approved' : 'rejected';
      save();
    },

    async readings(deckId) {
      deckOf(deckId);
      return st.readings.filter((r) => r.deck_id === deckId).sort((a, b) => a.surface.localeCompare(b.surface));
    },
    async teach(deckId, surface, reading) {
      await wait();
      const d = deckOf(deckId);
      if (d.lang === 'ja' && !/^[ぁ-ゖァ-ヺー　 ]+$/.test(reading)) throw new ApiError('bad-reading');
      if (d.lang === 'en' && !/^[A-Za-z][A-Za-z' -]*$/.test(reading)) throw new ApiError('bad-reading');
      const old = st.readings.find((r) => r.deck_id === deckId && r.surface === surface);
      if (old) old.reading = reading;
      else st.readings.push({ id: uuidish(), deck_id: deckId, surface, reading, added_by: meId() });
      save();
      return { ...(old ?? st.readings[st.readings.length - 1]) };
    },
    async removeReading(rid) {
      st.readings = st.readings.filter((r) => r.id !== rid);
      save();
    },

    async voice(deckId, input) {
      const d = deckOf(deckId);
      const { text, yomi } = input.cardId ? cardOf(input.cardId) : { text: input.text ?? '', yomi: input.yomi };
      const readings = st.readings.filter((r) => r.deck_id === deckId).map(({ surface, reading }) => ({ surface, reading }));
      // The reader needs no backend, so the stand-in speaks for real.
      const res = await fetch('/api/demo/voice', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ deck: d.lang === 'ja' ? 'kazamine' : 'maple-hollow', readings, card: { text, yomi, voice: d.voice, pace: d.pace } }),
      });
      if (!res.ok) throw new ApiError('unknown', String(res.status));
      return res.json();
    },
    async photoUrls(deckId) {
      deckOf(deckId);
      return Object.fromEntries(st.cards.filter((c) => c.deck_id === deckId && st.photos[c.id]).map((c) => [c.id, st.photos[c.id]]));
    },
    async uploadPhoto(cardId, jpeg) {
      await wait(600);
      const c = cardOf(cardId);
      st.photos[cardId] = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(jpeg);
      });
      c.photo_state = 'waiting';
      c.photo_id = uuidish();
      save();
    },

    async seats(deckId) {
      if (!isOwner(deckId)) throw new ApiError('not-member');
      return st.seats.filter((s) => s.deck_id === deckId).map(({ id: sid, nickname, user_id, joined_at }) => ({ id: sid, nickname, user_id, joined_at }));
    },
    async makeSeats(deckId, names): Promise<NewSeat[]> {
      await wait();
      if (!isOwner(deckId)) throw new ApiError('not-member');
      return names.map((nickname) => {
        const seat = { id: uuidish(), deck_id: deckId, nickname, user_id: null, joined_at: null, code: seatCode() };
        st.seats.push(seat);
        save();
        return { id: seat.id, nickname, code: seat.code };
      });
    },
    async resetSeat(deckId, seatId) {
      const seat = st.seats.find((s) => s.id === seatId && s.deck_id === deckId);
      if (!seat || !isOwner(deckId)) throw new ApiError('not-found');
      seat.code = seatCode();
      save();
      return { id: seat.id, nickname: seat.nickname, code: seat.code };
    },
    async join(seatId, code) {
      await wait();
      const seat = st.seats.find((s) => s.id === seatId);
      if (!seat || seat.code !== code) throw new ApiError('not-member', 'bad-code');
      const login = guestLogin(seat.deck_id, seat.nickname);
      const uid = login.password;
      seat.user_id = uid;
      seat.joined_at = now();
      st.members.push({ deck_id: seat.deck_id, user_id: uid, role: 'writer', display_name: seat.nickname });
      save();
      return login;
    },
    async invite(deckId) {
      if (!isOwner(deckId)) throw new ApiError('not-member');
      const code = inviteCode();
      st.invites[deckId] = code;
      save();
      return code;
    },
    async dropInvite(deckId) {
      delete st.invites[deckId];
      save();
    },
    async hasInvite(deckId) {
      return !!st.invites[deckId];
    },
    async peekInvite(code) {
      const deckId = Object.entries(st.invites).find(([, c]) => c === code)?.[0];
      const d = st.decks.find((x) => x.id === deckId);
      if (!d) throw new ApiError('not-member', 'bad-code');
      return { title: d.title, place: d.place, lang: d.lang as Lang, open: d.is_open };
    },
    async joinInvite(code, name) {
      await wait();
      const deckId = Object.entries(st.invites).find(([, c]) => c === code)?.[0];
      if (!deckId) throw new ApiError('not-member', 'bad-code');
      if (st.me && st.members.some((m) => m.deck_id === deckId && m.user_id === st.me)) return { deckId };
      if (st.me && !st.users[st.me]?.email.endsWith('.invalid')) {
        st.members.push({ deck_id: deckId, user_id: st.me, role: 'writer', display_name: name });
        save();
        return { deckId };
      }
      const login = guestLogin(deckId, name);
      st.members.push({ deck_id: deckId, user_id: login.password, role: 'writer', display_name: name });
      st.me = login.password;
      save();
      return { deckId, login };
    },
    async sandbox(lang) {
      await wait(500);
      const uid = id('u_sandbox');
      st.users[uid] = { name: lang === 'ja' ? 'ゲスト' : 'Guest', email: `${uid}@sandbox.karuta-town.invalid` };
      const deckId = seedDeck(st, lang === 'ja' ? KAZAMINE : MAPLE_HOLLOW, uid, st.users[uid].name, []);
      save();
      return { deckId, email: st.users[uid].email, password: uid };
    },
    async signInGuest(login) {
      st.me = login.password;
      save();
    },
  };
  return api;
}

/** Forget the fake world (used by the dev toolbar and before screenshots). */
export function resetFake() {
  localStorage.removeItem(KEY);
}
