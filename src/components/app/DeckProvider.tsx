'use client';

import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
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
  /** Load the deck once more, after it could not be loaded. */
  tryAgain: () => void;
  /** Cards and members again (the board polls this). */
  refresh: () => Promise<void>;
  reloadDeck: () => Promise<void>;
  reloadReadings: () => Promise<void>;
  /** Signed photo links by card id: the owner sees all, a writer their own and approved ones. */
  photos: Record<string, string>;
  /** True while nobody has touched the page for a while, so it has stopped asking for updates. */
  paused: boolean;
  setCard: (card: Card) => void;
  dropCard: (cardId: string) => void;
  nameOf: (userId: string) => string;
};

const Ctx = createContext<DeckState | null>(null);
const POLL_MS = 6000;
/** A page nobody has touched for this long stops polling, until the next tap, key or look. */
const IDLE_MS = 10 * 60_000;
/** Signed photo links last at least an hour; fetch new ones before that. */
const PHOTO_LINKS_MS = 50 * 60_000;
/** Play night and the print sheets work from what they loaded, so they never poll. */
const quietPage = (path: string) => /\/(play|print)(\/|$)/.test(path);

export function DeckProvider({ deckId, children }: { deckId: string; children: ReactNode }) {
  const api = useApi();
  const [me, setMe] = useState<Me | null>(null);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [paused, setPaused] = useState(false);
  const path = usePathname();
  const lastInput = useRef(0);
  const idle = useRef(false);
  const photosAt = useRef(0);

  const refresh = useCallback(async () => {
    try {
      const [c, m] = await Promise.all([api.cards(deckId), api.members(deckId)]);
      setCards(c);
      setMembers(m);
    } catch (e) {
      // A poll that fails is not worth a word, let alone the board; the next one tries again.
      if (e instanceof ApiError && e.code === 'signed-out') setError(e);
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
        if (alive) setError(e instanceof ApiError ? e : new ApiError('unknown', String(e)));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [api, deckId, attempt]);
  const tryAgain = useCallback(() => {
    setError(null);
    setLoading(true);
    setAttempt((n) => n + 1);
  }, []);

  // Photo links whenever a card gets, changes or loses its photo, and again before they expire.
  const photoKey = cards
    .filter((c) => c.photo_id)
    .map((c) => `${c.id}:${c.photo_id}:${c.photo_state}`)
    .sort()
    .join('|');
  const loadPhotos = useCallback(() => {
    photosAt.current = Date.now();
    return api.photoUrls(deckId).then(setPhotos, () => {});
  }, [api, deckId]);
  useEffect(() => {
    if (deck && photoKey) void loadPhotos();
  }, [deck, photoKey, loadPhotos]);

  // Poll while someone is using the page. A tab left open with nobody at it stops asking,
  // because every request keeps the database awake (and on the free plan its compute is a
  // monthly allowance); the next tap, key or return to the tab catches up at once.
  useEffect(() => {
    if (!deck) return;
    const polls = !quietPage(path);
    if (!idle.current) lastInput.current = Date.now();
    const linksOld = () => !!photoKey && Date.now() - photosAt.current > PHOTO_LINKS_MS;
    const wake = () => {
      lastInput.current = Date.now();
      if (linksOld()) void loadPhotos();
      if (!idle.current) return;
      idle.current = false;
      setPaused(false);
      if (polls) void refresh();
    };
    const tick = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastInput.current > IDLE_MS) {
        if (!idle.current && polls) setPaused(true);
        idle.current = true;
        return;
      }
      if (linksOld()) void loadPhotos();
      if (polls) void refresh();
    };
    // Coming back to the tab counts as using it.
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      const wasIdle = idle.current;
      wake();
      if (!wasIdle) tick();
    };
    const inputs = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const;
    inputs.forEach((name) => window.addEventListener(name, wake, { passive: true }));
    document.addEventListener('visibilitychange', onVisible);
    const timer = setInterval(tick, POLL_MS);
    return () => {
      clearInterval(timer);
      inputs.forEach((name) => window.removeEventListener(name, wake));
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [deck, path, photoKey, refresh, loadPhotos]);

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
      tryAgain,
      refresh,
      reloadDeck,
      reloadReadings,
      photos,
      paused,
      setCard: (card) => setCards((cs) => [...cs.filter((c) => c.id !== card.id), card]),
      dropCard: (cardId) => setCards((cs) => cs.filter((c) => c.id !== cardId)),
      nameOf: (userId) => members.find((m) => m.user_id === userId)?.display_name ?? '',
    }),
    [deckId, me, deck, members, cards, readings, loading, error, tryAgain, refresh, reloadDeck, reloadReadings, photos, paused],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDeck(): DeckState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useDeck() outside <DeckProvider>');
  return v;
}
