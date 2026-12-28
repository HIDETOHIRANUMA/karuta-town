'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError, type Me } from '@/lib/client/api';
import { useApi } from '@/lib/client/use-api';
import type { Card, Deck, Member, Reading } from '@/lib/types';

export type DeckState = {
  deckId: string;
  me: Me | null;
  deck: Deck | null;
  members: Member[];
  cards: Card[];
  readings: Reading[];
  isOwner: boolean;
  loading: boolean;
  error: ApiError | null;
  /** Cards and members again (the board polls this). */
  refresh: () => Promise<void>;
  reloadDeck: () => Promise<void>;
  reloadReadings: () => Promise<void>;
  /** Signed photo links by card id: the owner sees all, a writer their own and approved ones. */
  photos: Record<string, string>;
  setCard: (card: Card) => void;
  dropCard: (cardId: string) => void;
  nameOf: (userId: string) => string;
};

const Ctx = createContext<DeckState | null>(null);
const POLL_MS = 6000;

export function DeckProvider({ deckId, children }: { deckId: string; children: ReactNode }) {
  const api = useApi();
  const [me, setMe] = useState<Me | null>(null);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [photos, setPhotos] = useState<Record<string, string>>({});

  const fail = (e: unknown) => setError(e instanceof ApiError ? e : new ApiError('unknown', String(e)));

  const refresh = useCallback(async () => {
    try {
      const [c, m] = await Promise.all([api.cards(deckId), api.members(deckId)]);
      setCards(c);
      setMembers(m);
    } catch (e) {
      // A dropped poll is not worth a banner; the next one tries again.
      if (!(e instanceof ApiError && e.code === 'offline')) fail(e);
    }
  }, [api, deckId]);
  const reloadDeck = useCallback(async () => setDeck(await api.deck(deckId)), [api, deckId]);
  const reloadReadings = useCallback(async () => setReadings(await api.readings(deckId)), [api, deckId]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const who = await api.me();
        if (!alive) return;
        setMe(who);
        if (!who) throw new ApiError('signed-out');
        const [d, c, m, r] = await Promise.all([api.deck(deckId), api.cards(deckId), api.members(deckId), api.readings(deckId)]);
        if (!alive) return;
        setDeck(d);
        setCards(c);
        setMembers(m);
        setReadings(r);
      } catch (e) {
        if (alive) fail(e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [api, deckId]);

  // Photo links again whenever a card gets, changes or loses its photo (links last an hour).
  const photoKey = cards
    .filter((c) => c.image_key)
    .map((c) => `${c.id}:${c.image_key}:${c.image_state}`)
    .sort()
    .join('|');
  useEffect(() => {
    if (!deck || !photoKey) return;
    let alive = true;
    api.photoUrls(deckId).then((p) => alive && setPhotos(p), () => {});
    const timer = setInterval(() => api.photoUrls(deckId).then((p) => alive && setPhotos(p), () => {}), 50 * 60_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [api, deck, deckId, photoKey]);

  // Poll while the tab is in front, and catch up as soon as it comes back.
  useEffect(() => {
    if (!deck) return;
    const tick = () => document.visibilityState === 'visible' && void refresh();
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [deck, refresh]);

  const value = useMemo<DeckState>(
    () => ({
      deckId,
      me,
      deck,
      members,
      cards,
      readings,
      isOwner: !!deck && !!me && deck.owner_id === me.id,
      loading,
      error,
      refresh,
      reloadDeck,
      reloadReadings,
      photos,
      setCard: (card) => setCards((cs) => [...cs.filter((c) => c.id !== card.id), card]),
      dropCard: (cardId) => setCards((cs) => cs.filter((c) => c.id !== cardId)),
      nameOf: (userId) => members.find((m) => m.user_id === userId)?.display_name ?? '',
    }),
    [deckId, me, deck, members, cards, readings, loading, error, refresh, reloadDeck, reloadReadings, photos],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDeck(): DeckState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useDeck() outside <DeckProvider>');
  return v;
}
