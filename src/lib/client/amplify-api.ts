'use client';

import { createClient } from '@aws-amplifygen3/backend-client-js';
import { CARD_COLUMNS, DECK_COLUMNS, MEMBER_COLUMNS, READING_COLUMNS, type Card, type Deck, type Member, type Reading } from '@/lib/types';
import { ApiError, type Api, type ApiErrorCode, type Board, type DeckWithRole, type GuestLogin, type Me, type NewSeat, type Seat } from './api';
import { database } from './wake';

type PgError = { code?: string; message?: string; details?: string | null } | null;
type Answer<T> = { data: T | null; error: PgError; status?: number };

/** No answer at all, or one that says the server itself is in trouble. */
const unreachable = (status: number | undefined) => status === 0 || (status ?? 0) >= 500;

/** What a refusal by one of the app's own routes means to the page. */
const REFUSALS: Record<number, ApiErrorCode> = {
  400: 'bad-input',
  401: 'signed-out',
  403: 'not-member',
  404: 'not-found',
  429: 'limit',
  502: 'offline',
  503: 'offline',
  504: 'offline',
};

/** Turn a Data API refusal into something the page can say in words. */
export function toApiError({ error: e, status }: Pick<Answer<unknown>, 'error' | 'status'>): ApiError {
  const code = e?.code ?? '';
  const msg = `${e?.message ?? ''} ${e?.details ?? ''}`;
  if (code === '23505' || code === 'WRITE_CONFLICT') return new ApiError('taken', msg);
  if (code === '23514' && /already hold/.test(msg)) return new ApiError('limit', msg);
  if (code === '23514' && /kana|letters|sounds/.test(msg)) return new ApiError('bad-reading', msg);
  if (code === '23514') return new ApiError('bad-input', msg);
  if (code === '42501' && /not taking/.test(msg)) return new ApiError('closed', msg);
  if (code === '42501') return new ApiError('not-member', msg);
  if (code === 'PGRST116') return new ApiError('not-found', msg);
  return new ApiError(unreachable(status) ? 'offline' : 'unknown', msg);
}

function authError(e: { status?: number; code?: string; message?: string }): ApiError {
  return new ApiError(unreachable(e.status) ? 'offline' : 'auth', e.code ?? e.message);
}

function must<T>(res: Answer<T>, notFound = false): T {
  if (res.error) throw toApiError(res);
  if (res.data === null) throw new ApiError(notFound ? 'not-found' : 'unknown');
  return res.data;
}

export function createAmplifyApi(url: string, key: string, locale: string): Api {
  const backend = createClient(url, key, { auth: { locale }, global: { fetch: database.fetch } });

  /** Who is signed in here, or null. Not being able to find out is an error, not a null. */
  async function session() {
    const { data, error } = await backend.auth.getSession();
    if (error && unreachable((error as { status?: number }).status)) throw new ApiError('offline');
    return data?.session ?? null;
  }

  async function token(): Promise<string> {
    const jwt = (await session())?.access_token;
    if (!jwt) throw new ApiError('signed-out');
    return jwt;
  }

  async function route<T>(path: string, payload: unknown, opts: { method?: string; auth?: boolean } = {}): Promise<T> {
    const file = payload instanceof Blob;
    const headers: Record<string, string> = { 'content-type': file ? payload.type : 'application/json' };
    if (opts.auth !== false) headers.authorization = `Bearer ${await token()}`;
    let res: Response;
    try {
      res = await fetch(path, { method: opts.method ?? 'POST', headers, body: file ? payload : JSON.stringify(payload) });
    } catch (e) {
      throw new ApiError('offline', e instanceof Error ? e.message : undefined);
    }
    const out = (await res.json().catch(() => ({}))) as T & { error?: string; message?: string };
    if (!res.ok) throw new ApiError(REFUSALS[res.status] ?? 'unknown', out.message ?? out.error);
    return out;
  }

  const api: Api = {
    async me(): Promise<Me | null> {
      const u = (await session())?.user;
      if (!u) return null;
      const email = u.email ?? null;
      return { id: u.id, name: u.name ?? '', email, guest: !!email && email.endsWith('.invalid') };
    },
    async signIn(email, password) {
      const { error } = await backend.auth.signIn.email({ email, password });
      if (error) throw authError(error);
    },
    async signUp(email, password, name, callbackURL) {
      const { data, error } = await backend.auth.signUp.email({ email, password, name, callbackURL });
      if (error) throw authError(error);
      return { signedIn: !!data?.session };
    },
    async signOut() {
      await backend.auth.signOut();
    },

    async myDecks(): Promise<DeckWithRole[]> {
      const me = await api.me();
      if (!me) throw new ApiError('signed-out');
      const rows = must(await backend.from('decks').select(DECK_COLUMNS).order('created_at', { ascending: false })) as Deck[];
      return rows.map((d) => ({ ...d, role: d.owner_id === me.id ? 'owner' : 'writer' }));
    },
    async createDeck(input) {
      const res = await backend.rpc('create_deck', {
        p_title: input.title,
        p_place: input.place,
        p_lang: input.lang,
        p_voice: input.voice,
        p_display_name: input.displayName,
      });
      return must(res) as string;
    },
    async deck(id) {
      return must(await backend.from('decks').select(DECK_COLUMNS).eq('id', id).maybeSingle(), true) as Deck;
    },
    async updateDeck(id, patch) {
      return must(await backend.from('decks').update(patch).eq('id', id).select(DECK_COLUMNS).maybeSingle(), true) as Deck;
    },
    async deleteDeck(id) {
      // Through the server, so photos and seat accounts go too.
      await route('/api/deck', { deckId: id }, { method: 'DELETE' });
    },

    async board(deckId) {
      // One question instead of four. A backend that has slept long answers one at once, but
      // needs three seconds for several that arrive at the same moment.
      const { cards, members, readings, ...deck } = must(
        await backend
          .from('decks')
          .select(`${DECK_COLUMNS}, cards(${CARD_COLUMNS}), members:deck_members(${MEMBER_COLUMNS}), readings(${READING_COLUMNS})`)
          .eq('id', deckId)
          .order('surface', { referencedTable: 'readings' })
          .maybeSingle(),
        true,
      ) as Deck & Omit<Board, 'deck'>;
      return { deck, cards, members, readings };
    },
    async members(deckId) {
      return must(await backend.from('deck_members').select(MEMBER_COLUMNS).eq('deck_id', deckId)) as Member[];
    },
    async cards(deckId) {
      return must(await backend.from('cards').select(CARD_COLUMNS).eq('deck_id', deckId)) as Card[];
    },
    async claim(deckId, letter) {
      return must(await backend.from('cards').insert({ deck_id: deckId, letter }).select(CARD_COLUMNS).single()) as Card;
    },
    async saveCard(cardId, patch) {
      return must(await backend.from('cards').update(patch).eq('id', cardId).select(CARD_COLUMNS).maybeSingle(), true) as Card;
    },
    async releaseCard(cardId) {
      const gone = must(await backend.from('cards').delete().eq('id', cardId).select('id')) as unknown[];
      if (!gone.length) throw new ApiError('not-member');
    },
    async approveCard(cardId, approved) {
      must(await backend.from('cards').update({ approved_at: approved ? new Date().toISOString() : null }).eq('id', cardId).select('id').maybeSingle(), true);
    },
    async decidePhoto(cardId, ok) {
      must(await backend.from('cards').update({ photo_state: ok ? 'approved' : 'rejected' }).eq('id', cardId).select('id').maybeSingle(), true);
    },

    async readings(deckId) {
      return must(await backend.from('readings').select(READING_COLUMNS).eq('deck_id', deckId).order('surface')) as Reading[];
    },
    async teach(deckId, surface, reading) {
      const ins = await backend.from('readings').insert({ deck_id: deckId, surface, reading }).select(READING_COLUMNS).single();
      if (!ins.error) return ins.data as Reading;
      const err = toApiError(ins);
      if (err.code !== 'taken') throw err;
      // The word is already in the book: change its reading (its adder or the owner may).
      const upd = await backend.from('readings').update({ reading }).eq('deck_id', deckId).eq('surface', surface).select(READING_COLUMNS).maybeSingle();
      if (upd.error) throw toApiError(upd);
      if (!upd.data) throw new ApiError('not-member');
      return upd.data as Reading;
    },
    async removeReading(id) {
      must(await backend.from('readings').delete().eq('id', id).select('id'));
    },

    voice: (deckId, input) => route('/api/voice', { deckId, ...input }),
    photoUrls: async (deckId) => (await route<{ urls: Record<string, string> }>('/api/photo/urls', { deckId })).urls,
    uploadPhoto: (cardId, jpeg) => route(`/api/photo?card=${cardId}`, jpeg),

    async seats(deckId) {
      return must(await backend.from('seats').select('id, nickname, user_id, joined_at').eq('deck_id', deckId).order('created_at')) as Seat[];
    },
    makeSeats: async (deckId, names) => (await route<{ seats: NewSeat[] }>('/api/seats', { deckId, names })).seats,
    resetSeat: async (deckId, seatId) => (await route<{ seat: NewSeat }>('/api/seats', { deckId, seatId }, { method: 'PATCH' })).seat,
    join: (seatId, code) => route<GuestLogin>('/api/join', { seatId, code }, { auth: false }),
    invite: async (deckId) => (await route<{ code: string }>('/api/invite', { deckId })).code,
    dropInvite: async (deckId) => {
      await route('/api/invite', { deckId }, { method: 'DELETE' });
    },
    async hasInvite(deckId) {
      const rows = must(await backend.from('deck_invites').select('deck_id').eq('deck_id', deckId)) as unknown[];
      return rows.length > 0;
    },
    peekInvite: (code) => route('/api/invite/peek', { code }, { auth: false }),
    async joinInvite(code, name) {
      const signedIn = !!(await session());
      const out = await route<{ deckId: string; email?: string; password?: string; nickname?: string }>(
        '/api/invite/join',
        { code, name },
        { auth: signedIn },
      );
      if (out.email && out.password) {
        const login = { deckId: out.deckId, email: out.email, password: out.password, nickname: out.nickname };
        await api.signInGuest(login);
        return { deckId: out.deckId, login };
      }
      return { deckId: out.deckId };
    },
    sandbox: (lang) => route<GuestLogin>('/api/sandbox', { lang }, { auth: false }),
    async signInGuest(login) {
      // Whoever is signed in on this device leaves first. Usually nobody is.
      const { data } = await backend.auth.getSession();
      if (data?.session) await backend.auth.signOut().catch(() => {});
      await api.signIn(login.email, login.password);
    },
  };
  return api;
}
