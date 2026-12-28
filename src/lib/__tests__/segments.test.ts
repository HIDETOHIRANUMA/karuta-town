import { describe, expect, it } from 'vitest';
import { isValidReading, segmentReadings, surfacesUsed, usesSurface } from '../reading-book';

describe('segmentReadings', () => {
  it('marks reading-book words, longest first', () => {
    const segs = segmentReadings('上水上の 水上に 橋', [
      { surface: '水上', reading: 'みなかみ' },
      { surface: '上水上', reading: 'かみみなかみ' },
    ], 'ja');
    expect(segs).toEqual([
      { text: '上水上', reading: 'かみみなかみ' },
      { text: 'の ' },
      { text: '水上', reading: 'みなかみ' },
      { text: 'に 橋' },
    ]);
  });

  it('matches English words whole and keeps the card’s own capitals', () => {
    const segs = segmentReadings('Houston Street, not Houstonia', [{ surface: 'houston', reading: 'How stun' }], 'en');
    expect(segs).toEqual([{ text: 'Houston', reading: 'How stun' }, { text: ' Street, not Houstonia' }]);
  });
});

describe('usesSurface', () => {
  it('agrees with the voice about whole words', () => {
    expect(usesSurface('Lima beans at Lima Market', 'Lima', 'en')).toBe(true);
    expect(usesSurface('Climate', 'lima', 'en')).toBe(false);
    expect(usesSurface('水上の橋', '水上', 'ja')).toBe(true);
    expect(usesSurface('水の上', '水上', 'ja')).toBe(false);
  });
});

describe('surfacesUsed', () => {
  it('lists the book’s words a card says, once each, spelled as the book spells them', () => {
    const book = [
      { surface: 'Lima', reading: 'LY-muh' },
      { surface: 'Houston', reading: 'HOW-stuhn' },
    ];
    expect(surfacesUsed('LIMA to Lima, by way of Climate Road', book, 'en')).toEqual(['Lima']);
  });
});

describe('isValidReading', () => {
  it('takes kana for a Japanese deck and plain spelling for an English one', () => {
    expect(isValidReading('ja', 'みなかみ')).toBe(true);
    expect(isValidReading('ja', '水上')).toBe(false);
    expect(isValidReading('en', 'HOW-stuhn')).toBe(true);
    expect(isValidReading('en', 'haʊ')).toBe(false);
    expect(isValidReading('en', ' ')).toBe(false);
  });
});
