import { describe, expect, it } from 'vitest';
import { segmentReadings, usesSurface } from '../ssml';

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

import { compileSpeech } from '../ssml';

describe('English line breaks', () => {
  it('pause at " / " and never say "slash"', () => {
    const c = compileSpeech('Maple Hollow / where the creek bends', [], { lang: 'en' });
    expect(c.ssml).toBe('<speak>Maple Hollow <break time="300ms"/> where the creek bends</speak>');
    expect(c.ssml.includes('/ ')).toBe(false);
  });
});
