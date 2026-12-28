import { describe, expect, it } from 'vitest';
import { KAZAMINE, MAPLE_HOLLOW } from '../../content/sample-decks';
import { checkCard } from '../card-check';
import { speechFor } from '../reader';
import type { ReadingEntry } from '../reading-book';
import { wordSpans } from '../server/voice';
import { spokenLine } from '../word-spans';

const heard = (text: string, readings: ReadingEntry[]) => spokenLine(text, wordSpans(text, speechFor({ text, readings, lang: 'ja' }), [], 'ja'));

// The sample decks are what a visitor sees first: every card must pass its own rules. Cards
// with no written reading are judged by what the voice says once it has had the lesson.
describe('sample decks', () => {
  for (const deck of [KAZAMINE, MAPLE_HOLLOW]) {
    const { surface, reading } = deck.lesson;
    const taught = [...deck.readings, { surface, reading }];
    for (const card of deck.cards) {
      it(`${deck.key} ${card.letter} starts with its letter and keeps 5-7-5`, () => {
        const said = deck.lang === 'ja' && !card.yomi ? heard(card.text, taught) : null;
        const check = checkCard({ lang: deck.lang, letter: card.letter, text: card.text, yomi: card.yomi, heard: said });
        expect(check.problems).toEqual([]);
        if (deck.lang === 'ja') expect(check.rhythm?.label).toBe('5・7・5');
        else expect(check.syllables).toEqual([5, 7, 5]);
      });
    }
  }

  it('the voice’s first mistake in 風峰町 is caught by its own letter', () => {
    const card = KAZAMINE.cards[0];
    const check = checkCard({ lang: 'ja', letter: card.letter, text: card.text, yomi: card.yomi, heard: heard(card.text, KAZAMINE.readings) });
    expect(check.problems).toEqual(['voice-starts']);
  });
});
