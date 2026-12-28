import { randomInt } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { makeSeatCode, plainCode } from '../seat-code';

const codes = Array.from({ length: 3000 }, () => makeSeatCode((below) => randomInt(below)));

describe('the code on a seat card', () => {
  it('is four letters and four numbers, with nothing twice', () => {
    for (const code of codes) {
      expect(code).toMatch(/^[a-z]{4}[0-9]{4}$/);
      expect(new Set(code).size).toBe(8);
    }
  });
  it('has nothing a child could mix up, or giggle at', () => {
    for (const code of codes) expect(code).not.toMatch(/[aeioulcfgsv01]/);
  });
  it('is different every time', () => {
    expect(new Set(codes).size).toBeGreaterThan(2990);
  });
  it('can be typed the way it is printed', () => {
    expect(plainCode(' KMPW 2947 ')).toBe('kmpw2947');
    expect(plainCode('kmpw　2947')).toBe('kmpw2947');
  });
});
