// What the pages need from the backend, as one interface. The real one talks to the
// Amplify backend and the app's own API routes; a fake one (fake-api.ts) runs in memory
// for design work and for tests of the pages.

import type { Clip } from '@/components/voice/useClipPlayer';
import type { Lang } from '@/lib/reading-book';
import type { Card, Deck, Member, Reading, Voice } from '@/lib/types';

export type Me = { id: string; name: string; email: string | null; guest: boolean };

export type ApiErrorCode =
  | 'taken'
  | 'limit'
  | 'closed'
  | 'not-member'
  | 'not-found'
  | 'bad-input'
  | 'bad-reading'
  | 'signed-out'
  | 'offline'
  | 'auth'
  | 'unknown';

export class ApiError extends Error {
  constructor(
    public code: ApiErrorCode,
    message?: string,
  ) {
    super(message ?? code);
  }
}

export type DeckWithRole = Deck & { role: 'owner' | 'writer' };
/** All a deck's pages work from. */
export type Board = { deck: Deck; cards: Card[]; members: Member[]; readings: Reading[] };
export type Seat = { id: string; nickname: string; user_id: string | null; joined_at: string | null };
export type NewSeat = { id: string; nickname: string; code: string };
export type GuestLogin = { deckId: string; email: string; password: string; nickname?: string };

export interface Api {
  me(): Promise<Me | null>;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string, name: string, callbackURL: string): Promise<{ signedIn: boolean }>;
  signOut(): Promise<void>;

  myDecks(): Promise<DeckWithRole[]>;
  createDeck(input: { title: string; place: string; lang: Lang; voice: Voice; displayName: string }): Promise<string>;
  deck(id: string): Promise<Deck>;
  updateDeck(id: string, patch: Partial<Pick<Deck, 'title' | 'place' | 'voice' | 'pace' | 'card_face' | 'cards_per_writer' | 'is_open' | 'is_public'>>): Promise<Deck>;
  deleteDeck(id: string): Promise<void>;

  /** The deck with its cards, members and book of readings, asked for in one go. */
  board(deckId: string): Promise<Board>;
  members(deckId: string): Promise<Member[]>;
  cards(deckId: string): Promise<Card[]>;
  claim(deckId: string, letter: string): Promise<Card>;
  saveCard(cardId: string, patch: Partial<Pick<Card, 'text' | 'yomi' | 'pen_name'>>): Promise<Card>;
  releaseCard(cardId: string): Promise<void>;
  approveCard(cardId: string, approved: boolean): Promise<void>;
  decidePhoto(cardId: string, ok: boolean): Promise<void>;

  readings(deckId: string): Promise<Reading[]>;
  teach(deckId: string, surface: string, reading: string): Promise<Reading>;
  removeReading(id: string): Promise<void>;

  voice(deckId: string, input: { cardId?: string; text?: string; yomi?: string }): Promise<Clip>;
  photoUrls(deckId: string): Promise<Record<string, string>>;
  uploadPhoto(cardId: string, jpeg: Blob): Promise<void>;

  seats(deckId: string): Promise<Seat[]>;
  makeSeats(deckId: string, names: string[]): Promise<NewSeat[]>;
  resetSeat(deckId: string, seatId: string): Promise<NewSeat>;
  join(seatId: string, code: string): Promise<GuestLogin>;
  invite(deckId: string): Promise<string>;
  dropInvite(deckId: string): Promise<void>;
  hasInvite(deckId: string): Promise<boolean>;
  peekInvite(code: string): Promise<{ title: string; place: string; lang: Lang; open: boolean }>;
  /** Signed in: joins with that account (no login returned). Not signed in: a guest login. */
  joinInvite(code: string, name: string): Promise<{ deckId: string; login?: GuestLogin }>;
  sandbox(lang: Lang): Promise<GuestLogin>;
  signInGuest(login: GuestLogin): Promise<void>;
}
