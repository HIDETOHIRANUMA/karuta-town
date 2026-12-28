import { describe, expect, it } from 'vitest';
import { baseKana, firstKana, isKanaOnly, LETTER_SETS, moraCount, moraGroups, rhythmOf, toHiragana } from '../kana';

describe('letter sets', () => {
  it('has 44 kana and 26 letters, each once', () => {
    expect(LETTER_SETS.kana44).toHaveLength(44);
    expect(new Set(LETTER_SETS.kana44).size).toBe(44);
    expect(LETTER_SETS.az26).toHaveLength(26);
  });
});

describe('kana basics', () => {
  it('turns katakana into hiragana', () => {
    expect(toHiragana('カザハラ')).toBe('かざはら');
    expect(toHiragana('ラーメン')).toBe('らーめん');
  });
  it('maps voiced kana to their plain kana', () => {
    expect(baseKana('が')).toBe('か');
    expect(baseKana('ぱ')).toBe('は');
    expect(baseKana('ヴ')).toBe('う');
    expect(baseKana('み')).toBe('み');
  });
  it('knows kana-only text', () => {
    expect(isKanaOnly('みなかみの はしを わたれば')).toBe(true);
    expect(isKanaOnly('水上の 橋')).toBe(false);
  });
});

describe('morae', () => {
  it('counts small kana with the kana before them', () => {
    expect(moraCount('きょう')).toBe(2);
    expect(moraCount('がっこう')).toBe(4);
    expect(moraCount('しゃしん')).toBe(3);
    expect(moraCount('ラーメン')).toBe(4);
  });
  it('splits phrases at spaces and punctuation', () => {
    expect(moraGroups('みなかみの　はしをわたれば、がっこうだ')).toEqual([5, 7, 5]);
  });
  it('reads 5-7-5 and 7-5, allowing one extra mora a phrase', () => {
    expect(rhythmOf('みなかみの はしをわたれば がっこうだ')).toMatchObject({ shape: 'five-seven-five', exact: true, label: '5・7・5' });
    expect(rhythmOf('かざはらの かざみのにわとり はるをよぶ')).toMatchObject({ shape: 'five-seven-five', exact: false });
    expect(rhythmOf('ゆうやけこやけの おかのみち')).toMatchObject({ shape: 'seven-five', exact: false, label: '8・5' });
    expect(rhythmOf('あいうえお')).toMatchObject({ shape: 'free', label: '5' });
  });
});

describe('first sound', () => {
  it('takes the plain first kana', () => {
    expect(firstKana('がっこうへ')).toBe('か');
    expect(firstKana('　みなかみ')).toBe('み');
    expect(firstKana('ABC')).toBeNull();
  });
});
