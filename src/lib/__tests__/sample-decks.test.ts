import { describe, expect, it } from 'vitest';
import { checkCard } from '../card-check';
import { KAZAMINE, MAPLE_HOLLOW } from '../../content/sample-decks';

// The sample decks are what judges and the video see first: every card must pass its own rules.
describe('sample decks', () => {
  for (const deck of [KAZAMINE, MAPLE_HOLLOW]) {
    for (const card of deck.cards) {
      it(`${deck.key} ${card.letter} starts with its letter and keeps 5-7-5`, () => {
        const check = checkCard({ lang: deck.lang, letter: card.letter, text: card.text, yomi: card.yomi });
        expect(check.problems).toEqual([]);
        if (deck.lang === 'ja') expect(check.rhythm?.label).toBe('5・7・5');
        else expect(check.syllables).toEqual([5, 7, 5]);
      });
    }
  }
});
