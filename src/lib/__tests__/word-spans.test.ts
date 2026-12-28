import { describe, expect, it } from 'vitest';
import { spanAt, spokenLine, type WordSpan } from '../word-spans';

const text = '水上の 橋';
const spans: WordSpan[] = [
  { start: 0, end: 2, timeMs: 100, text: '水上', says: 'みなかみ', taught: true },
  { start: 2, end: 3, timeMs: 620, text: 'の', says: 'の' },
  { start: 4, end: 5, timeMs: 1200, text: '橋', says: 'はし' },
];

describe('spanAt', () => {
  it('is the word being said at that moment', () => {
    expect(spanAt(spans, 50)).toBeNull();
    expect(spanAt(spans, 100)?.text).toBe('水上');
    expect(spanAt(spans, 1100)?.text).toBe('の');
    expect(spanAt(spans, 9000)?.text).toBe('橋');
  });
});

describe('spokenLine', () => {
  it('is the card as the voice reads it, with the card’s own spaces', () => {
    expect(spokenLine(text, spans)).toBe('みなかみの はし');
  });
});
