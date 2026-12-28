// What the editor tells a writer about their card, and what the server re-checks.
// None of this blocks a card except the first-sound rule and the length limit:
// rhythm is a hint, as it is when a class writes karuta on paper.

import { firstLetter, syllableGroups } from './english';
import { firstKana, isHiragana, isKanaOnly, rhythmOf, toHiragana, type Rhythm } from './kana';
import type { Lang } from './reading-book';

/** A Japanese verse is short in characters; an English one needs about half as many again. */
export const MAX_CARD_TEXT = { ja: 60, en: 90 } as const;

export type CardProblem = 'empty' | 'too-long' | 'first-sound' | 'needs-yomi' | 'voice-starts';

export type CardCheck = {
  rhythm: Rhythm | null;
  syllables: number[] | null;
  /** The sound the card starts with, as the rule reads it (plain kana or A–Z). */
  startsWith: string | null;
  problems: CardProblem[];
};

/**
 * `heard` is the card in kana as the voice reads it. When the author has written no reading, the
 * rhythm is counted from it, and the oldest rule of karuta, that the み card starts with み,
 * catches a voice that reads the town's name wrong.
 */
export function checkCard(input: { lang: Lang; letter: string; text: string; yomi?: string; heard?: string | null }): CardCheck {
  const text = input.text.trim();
  const yomi = (input.yomi ?? '').trim();
  const problems: CardProblem[] = [];
  if (!text) problems.push('empty');
  if (text.length > MAX_CARD_TEXT[input.lang] || yomi.length > MAX_CARD_TEXT.ja) problems.push('too-long');

  if (input.lang === 'en') {
    const startsWith = firstLetter(text);
    if (text && startsWith !== input.letter.toUpperCase()) problems.push('first-sound');
    return { rhythm: null, syllables: text ? syllableGroups(text) : [], startsWith, problems };
  }

  // Japanese: the sound comes from the reading when there is one, else from a kana-only card.
  const sound = yomi || (isKanaOnly(text) ? text : '');
  const heard = sound ? '' : (input.heard ?? '').trim();
  const rhythm = sound || heard ? rhythmOf(sound || heard) : null;
  let startsWith: string | null = null;
  if (sound) {
    startsWith = firstKana(sound);
  } else if (text) {
    const first = toHiragana([...text][0] ?? '');
    if (isHiragana(first)) startsWith = firstKana(first);
  }
  if (!sound && !startsWith && heard) {
    startsWith = firstKana(heard);
    if (startsWith && startsWith !== input.letter) problems.push('voice-starts');
  } else {
    if (text && !sound && !startsWith) problems.push('needs-yomi');
    if (startsWith && startsWith !== input.letter) problems.push('first-sound');
  }
  return { rhythm, syllables: null, startsWith, problems };
}

export function isPublishable(check: CardCheck): boolean {
  return !check.problems.some((p) => p === 'empty' || p === 'too-long' || p === 'first-sound');
}
