// Rows as the Data API returns them. Column lists live next to the queries
// (column grants mean `select=*` is refused), so these are the only shapes.

import type { LetterSet } from './kana';
import type { Lang } from './reading-book';

export type Voice = 'aoi' | 'yuki' | 'haruto' | 'martha' | 'iris' | 'edith' | 'vincent' | 'danny';
/** The readers a deck can choose from; the first is where a new deck starts. */
export const VOICES: Record<Lang, Voice[]> = {
  ja: ['aoi', 'yuki', 'haruto'],
  en: ['martha', 'iris', 'edith', 'vincent', 'danny'],
};

export type Pace = 'normal' | 'slow';
export type CardFace = 'mincho' | 'kyokasho';
export type PhotoState = 'none' | 'waiting' | 'approved' | 'rejected';

export type Deck = {
  id: string;
  owner_id: string;
  title: string;
  place: string;
  lang: Lang;
  letter_set: LetterSet;
  voice: Voice;
  pace: Pace;
  card_face: CardFace;
  cards_per_writer: number;
  is_open: boolean;
  is_public: boolean;
  share_slug: string | null;
  is_sandbox: boolean;
  created_at: string;
};

export type Member = {
  deck_id: string;
  user_id: string;
  role: 'owner' | 'writer';
  display_name: string;
};

export type Card = {
  id: string;
  deck_id: string;
  letter: string;
  author_id: string;
  pen_name: string | null;
  text: string;
  yomi: string;
  written_at: string | null;
  approved_at: string | null;
  photo_id: string | null;
  photo_state: PhotoState;
  updated_at: string;
};

export type Reading = {
  id: string;
  deck_id: string;
  surface: string;
  reading: string;
  added_by: string;
};

export const DECK_COLUMNS =
  'id, owner_id, title, place, lang, letter_set, voice, pace, card_face, cards_per_writer, is_open, is_public, share_slug, is_sandbox, created_at';
export const MEMBER_COLUMNS = 'deck_id, user_id, role, display_name';
export const CARD_COLUMNS =
  'id, deck_id, letter, author_id, pen_name, text, yomi, written_at, approved_at, photo_id, photo_state, updated_at';
export const READING_COLUMNS = 'id, deck_id, surface, reading, added_by';

/** The state a letter shows on the claim board. */
export type LetterState = 'open' | 'claimed' | 'written' | 'approved';

export function letterState(card: Card | undefined): LetterState {
  if (!card) return 'open';
  if (card.approved_at) return 'approved';
  if (card.text.trim()) return 'written';
  return 'claimed';
}
