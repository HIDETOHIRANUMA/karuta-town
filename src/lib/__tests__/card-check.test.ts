import { describe, expect, it } from 'vitest';
import { checkCard, isPublishable } from '../card-check';
import { syllableCount, syllableGroups, wordSyllables } from '../english';

describe('checkCard (Japanese)', () => {
  it('reads rhythm and first sound from the reading', () => {
    const c = checkCard({ lang: 'ja', letter: 'み', text: '水上の 橋をわたれば 学校だ', yomi: 'みなかみの はしをわたれば がっこうだ' });
    expect(c.rhythm?.label).toBe('5・7・5');
    expect(c.startsWith).toBe('み');
    expect(c.problems).toEqual([]);
  });
  it('accepts a voiced first sound for its plain kana', () => {
    expect(checkCard({ lang: 'ja', letter: 'か', text: 'がっこうの かねが なる' }).problems).toEqual([]);
  });
  it('asks for a reading when a kanji card has none', () => {
    const c = checkCard({ lang: 'ja', letter: 'み', text: '水上の橋' });
    expect(c.problems).toContain('needs-yomi');
    expect(isPublishable(c)).toBe(true);
  });
  it('catches a card that starts with the wrong sound', () => {
    const c = checkCard({ lang: 'ja', letter: 'み', text: 'はしをわたる' });
    expect(c.problems).toContain('first-sound');
    expect(isPublishable(c)).toBe(false);
  });
  it('counts the rhythm from the voice when nobody wrote the reading', () => {
    const c = checkCard({ lang: 'ja', letter: 'み', text: '水上の 橋をわたれば 学校だ', heard: 'みなかみの はしをわたれば がっこうだ' });
    expect(c.rhythm?.label).toBe('5・7・5');
    expect(c.problems).toEqual([]);
  });
  it('notices when the voice starts a card with another letter, which is the voice’s mistake and not the author’s', () => {
    const c = checkCard({ lang: 'ja', letter: 'み', text: '水上の 橋をわたれば 学校だ', heard: 'すいじょうの はしをわたれば がっこうだ' });
    expect(c.problems).toEqual(['voice-starts']);
    expect(c.startsWith).toBe('す');
    expect(isPublishable(c)).toBe(true);
  });
  it('believes the author’s reading before the voice', () => {
    const c = checkCard({ lang: 'ja', letter: 'み', text: '水上の橋', yomi: 'みなかみのはし', heard: 'すいじょうのはし' });
    expect(c.problems).toEqual([]);
  });
});

describe('checkCard (English)', () => {
  it('checks the first letter', () => {
    expect(checkCard({ lang: 'en', letter: 'V', text: '"Versailles" rhymes with sails' }).problems).toEqual([]);
    expect(checkCard({ lang: 'en', letter: 'V', text: 'Cairo' }).problems).toContain('first-sound');
  });
  it('estimates syllables', () => {
    expect(wordSyllables('table')).toBe(2);
    expect(wordSyllables('cake')).toBe(1);
    expect(wordSyllables('river')).toBe(2);
    expect(wordSyllables('the')).toBe(1);
    expect(syllableCount('Every letter, one author')).toBe(8);
  });
  it('reads short capitals as letters, unless the whole verse shouts', () => {
    expect(wordSyllables('AWS')).toBe(5);
    expect(wordSyllables('YMCA')).toBe(4);
    expect(wordSyllables('OK')).toBe(2);
    expect(syllableGroups('AWS / Amplify Your Ideas: / a town reads its own.')).toEqual([5, 7, 5]);
    expect(syllableCount('HOUSTON STREET AT DAWN')).toBe(5);
  });
  it('splits a final "ea" after a vowel and a consonant', () => {
    expect(wordSyllables('idea')).toBe(3);
    expect(wordSyllables('ideas')).toBe(3);
    expect(wordSyllables('area')).toBe(3);
    expect(wordSyllables('flea')).toBe(1);
    expect(wordSyllables('bread')).toBe(1);
  });
});
