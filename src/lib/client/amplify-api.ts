'use client';

import { createClient } from '@aws-amplifygen3/backend-client-js';
import { CARD_COLUMNS, DECK_COLUMNS, MEMBER_COLUMNS, READING_COLUMNS, type Card, type Deck, type Member, type Reading } from '@/lib/types';
import { ApiError, type Api, type ApiErrorCode, type DeckWithRole, type GuestLogin, type Me, type NewSeat, type Seat } from './api';

type PgError = { code?: string; message?: string; details?: string | null } | null;

/** Turn a Data API refusal into something the page can say in words. */
export function toApiError(e: PgError, fallback: ApiErrorCode = 'unknown'): ApiError {
  const code = e?.code ?? '';
  const msg = `${e?.message ?? ''} ${e?.details ?? ''}`;
  if (code === '23505' || code === 'WRITE_CONFLICT') return new ApiError('taken', msg);
  if (code === '23514' && /already hold/.test(msg)) return new ApiError('limit', msg);
  if (code === '23514' && /kana|letters|sounds/.test(msg)) return new ApiError('bad-reading', msg);
  if (code === '23514') return new ApiError('bad-input', msg);
  if (code === '42501' && /not taking/.test(msg)) return new ApiError('closed', msg);
  if (code === '42501') return new ApiError('not-member', msg);
  if (code === 'PGRST116') return new ApiError('not-found', msg);
  if (/fetch|network/i.test(msg)) return new ApiError('offline', msg);
  return new ApiError(fallback, msg);
}

function must<T>(res: { data: T | null; error: PgError }, notFound = false): T {
  if (res.error) throw toApiError(res.error);
  if (res.data === null) throw new ApiError(notFound ? 'not-found' : 'unknown');
  return res.data;
}

export function createAmplifyApi(url: string, key: string, locale: string): Api {
  const backend = createClient(url, key, { auth: { locale } });

  async function token(): Promise<string> {
    const { data } = await backend.auth.getSession();
    const jwt = data?.session?.access_token;
    if (!jwt) throw new ApiError('signed-out');
    return jwt;
  }

  async function route<T>(path: string, payload: unknown, opts: { method?: string; auth?: boolean } = {}): Promise<T> {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (opts.auth !== false) headers.authorization = `Bearer ${await token()}`;
    let res: Response;
    try {
      res = await fetch(path, { method: opts.method ?? 'POST', headers, body: JSON.stringify(payload) });
    } catch (e) {
      throw new ApiError('offline', e instanceof Error ? e.message : undefined);
    }
    const out = (await res.json().catch(() => ({}))) as T & { error?: string; message?: string };
    if (!res.ok) {
      const code: ApiErrorCode =
        res.status === 429 || out.error === 'limit'
          ? 'limit'
          : res.status === 401
            ? 'signed-out'
            : res.status === 404
              ? 'not-found'
              : res.status === 403
                ? 'not-member'
                : res.status === 400
                  ? 'bad-input'
                  : 'unknown';
      throw new ApiError(code, out.message ?? out.error);
    }
    return out;
  }

  const api: Api = {
    async me(): Promise<Me | null> {
      const { data, error } = await backend.auth.getSession();
      if (error && (error as { status?: number }).status === 0) throw new ApiError('offline');
      const u = data?.session?.user;
      if (!u) return null;
      const email = u.email ?? null;
      return { id: u.id, name: u.name ?? '', email, guest: !!email && email.endsWith('.invalid') };
    },
    async signIn(email, password) {
      const { error } = await backend.auth.signIn.email({ email, password });
      if (error) throw new ApiError((error as { status?: number }).status === 0 ? 'offline' : 'auth', error.code ?? error.message);
    },
    async signUp(email, password, name, callbackURL) {
      const { data, error } = await backend.auth.signUp.email({ email, password, name, callbackURL });
      if (error) throw new ApiError((error as { status?: number }).status === 0 ? 'offline' : 'auth', error.code ?? error.message);
      return { signedIn: !!data?.session };
    },
    async signOut() {
      await backend.auth.signOut();
    },

    async myDecks(): Promise<DeckWithRole[]> {
      const me = await api.me();
      if (!me) throw new ApiError('signed-out');
      const [decks, roles] = await Promise.all([
        backend.from('decks').select(DECK_COLUMNS).order('created_at', { ascending: false }),
        backend.from('deck_members').select('deck_id, role').eq('user_id', me.id),
      ]);
      const roleOf = new Map((must(roles) as { deck_id: string; role: 'owner' | 'writer' }[]).map((r) => [r.deck_id, r.role]));
      return (must(decks) as Deck[]).map((d) => ({ ...d, role: d.owner_id === me.id ? 'owner' : roleOf.get(d.id) ?? 'writer' }));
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
      must(await backend.from('cards').update({ image_state: ok ? 'approved' : 'rejected' }).eq('id', cardId).select('id').maybeSingle(), true);
    },

    async readings(deckId) {
      return must(await backend.from('readings').select(READING_COLUMNS).eq('deck_id', deckId).order('surface')) as Reading[];
    },
    async teach(deckId, surface, reading) {
      const ins = await backend.from('readings').insert({ deck_id: deckId, surface, reading }).select(READING_COLUMNS).single();
      if (!ins.error) return ins.data as Reading;
      const err = toApiError(ins.error);
      if (err.code !== 'taken') throw err;
      // The word is already in the book: change its reading (its adder or the owner may).
      const upd = await backend.from('readings').update({ reading }).eq('deck_id', deckId).eq('surface', surface).select(READING_COLUMNS).maybeSingle();
      if (upd.error) throw toApiError(upd.error);
      if (!upd.data) throw new ApiError('not-member');
      return upd.data as Reading;
    },
    async removeReading(id) {
      must(await backend.from('readings').delete().eq('id', id).select('id'));
    },

    voice: (deckId, input) => route('/api/voice', { deckId, ...input }),
    photoUrls: async (deckId) => (await route<{ urls: Record<string, string> }>('/api/photo/urls', { deckId })).urls,
    async uploadPhoto(cardId, jpeg) {
      const { key, url } = await route<{ key: string; url: string }>('/api/photo/upload', { cardId, size: jpeg.size });
      const put = await fetch(url, { method: 'PUT', headers: { 'content-type': 'image/jpeg' }, body: jpeg });
      if (!put.ok) throw new ApiError('unknown', `upload ${put.status}`);
      return route('/api/photo/check', { cardId, key });
    },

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
      const signedIn = !!(await api.me().catch(() => null));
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
      await backend.auth.signOut().catch(() => {});
      await api.signIn(login.email, login.password);
    },
  };
  return api;
}
