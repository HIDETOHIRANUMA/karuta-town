import { describe, expect, it } from 'vitest';
import { billedCharacters, compileSpeech, escapeXml, isValidReading } from '../ssml';

const book = [
  { surface: '水上', reading: 'みなかみ' },
  { surface: '風原', reading: 'かざはら' },
];

describe('compileSpeech (Japanese)', () => {
  it('wraps reading-book words in yomigana phonemes', () => {
    const c = compileSpeech('水上の 橋をわたれば 学校だ', book, { lang: 'ja' });
    expect(c.ssml).toBe(
      '<speak><phoneme alphabet="x-amazon-yomigana" ph="みなかみ">水上</phoneme>の <break time="250ms"/>橋をわたれば <break time="250ms"/>学校だ</speak>',
    );
    expect(c.applied).toEqual(['水上']);
  });
  it('keeps a map from every SSML index back to the card text', () => {
    const text = '水上の橋';
    const c = compileSpeech(text, book, { lang: 'ja' });
    const back = [...c.ssml].map((_, i) => c.sourceIndex[i]).filter((v) => v >= 0);
    expect(back).toEqual([0, 1, 2, 3]);
    expect(c.sourceIndex.length).toBe(c.ssml.length);
  });
  it('prefers the longest entry', () => {
    const c = compileSpeech('上水上の村', [...book, { surface: '上水上', reading: 'かみみなかみ' }], { lang: 'ja' });
    expect(c.applied).toEqual(['上水上']);
    expect(c.ssml).toContain('ph="かみみなかみ">上水上</phoneme>');
  });
  it('slows down when asked', () => {
    expect(compileSpeech('かぜ', [], { lang: 'ja', pace: 'slow' }).ssml).toBe('<speak><prosody rate="85%">かぜ</prosody></speak>');
  });
});

describe('compileSpeech (English)', () => {
  const en = [{ surface: 'Versailles', reading: 'ver sails' }, { surface: 'Cairo', reading: 'kay roh' }];
  it('uses sub alias and matches whole words, any case', () => {
    const c = compileSpeech('V is for VERSAILLES, where Cairo Street ends', en, { lang: 'en' });
    expect(c.ssml).toBe('<speak>V is for <sub alias="ver sails">VERSAILLES</sub>, where <sub alias="kay roh">Cairo</sub> Street ends</speak>');
    expect(c.applied).toEqual(['Versailles', 'Cairo']);
  });
  it('does not match inside another word', () => {
    expect(compileSpeech('Cairolina', en, { lang: 'en' }).applied).toEqual([]);
  });
  it('escapes markup characters and keeps the map aligned', () => {
    const c = compileSpeech('A & B <3', [], { lang: 'en' });
    expect(c.ssml).toBe('<speak>A &amp; B &lt;3</speak>');
    expect(billedCharacters(c)).toBe('A & B <3'.length);
  });
});

describe('readings', () => {
  it('accepts kana for Japanese and spelled sounds for English', () => {
    expect(isValidReading('ja', 'みなかみ')).toBe(true);
    expect(isValidReading('ja', 'ミナカミ')).toBe(true);
    expect(isValidReading('ja', 'minakami')).toBe(false);
    expect(isValidReading('en', "ver sails")).toBe(true);
    expect(isValidReading('en', '<x>')).toBe(false);
  });
  it('escapes all five XML characters', () => {
    expect(escapeXml(`&<>"'`)).toBe('&amp;&lt;&gt;&quot;&apos;');
  });
});
