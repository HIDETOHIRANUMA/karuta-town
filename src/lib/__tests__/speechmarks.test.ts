import { describe, expect, it } from 'vitest';
import { compileSpeech } from '../ssml';
import { byteToIndexMap, parseSpeechMarks, spanAt, wordSpans } from '../speechmarks';

function utf8Offset(s: string, index: number) {
  return new TextEncoder().encode(s.slice(0, index)).length;
}

describe('byteToIndexMap', () => {
  it('maps UTF-8 byte offsets to string indices', () => {
    const m = byteToIndexMap('a水b');
    expect(m.get(0)).toBe(0);
    expect(m.get(1)).toBe(1);
    expect(m.get(4)).toBe(2);
    expect(m.get(5)).toBe(3);
  });
});

describe('wordSpans', () => {
  it('maps Polly word marks on SSML back onto the card text', () => {
    const text = '水上の 橋をわたれば';
    const c = compileSpeech(text, [{ surface: '水上', reading: 'みなかみ' }], { lang: 'ja' });
    // Fake marks the way Polly reports them: byte offsets into the SSML it was sent.
    const at = (word: string, from = 0) => {
      const i = c.ssml.indexOf(word, from);
      return { start: utf8Offset(c.ssml, i), end: utf8Offset(c.ssml, i + word.length) };
    };
    const lines = [
      { time: 6, type: 'word', ...at('水上'), value: '水上' },
      { time: 420, type: 'word', ...at('の'), value: 'の' },
      { time: 900, type: 'word', ...at('橋'), value: '橋' },
    ].map((m) => JSON.stringify(m)).join('\n');
    const spans = wordSpans(c, parseSpeechMarks(lines), text);
    expect(spans.map((s) => s.text)).toEqual(['水上', 'の', '橋']);
    expect(spans[0]).toMatchObject({ start: 0, end: 2, timeMs: 6 });
    expect(spanAt(spans, 500)?.text).toBe('の');
    expect(spanAt(spans, 0)).toBeNull();
  });
  it('survives a broken line', () => {
    expect(parseSpeechMarks('{"time":1,"type":"word","start":0,"end":1,"value":"a"}\nnot json\n')).toHaveLength(1);
  });
});
