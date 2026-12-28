import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Recording } from '../../reader';
import type { ReadingEntry } from '../../reading-book';
import { voiceCard, type ClipStore } from '../voice';

const minakami = { surface: '水上', reading: 'みなかみ' };
const how = { voice: 'aoi', pace: 'slow' } as const;

/** A store that has every clip already, so nothing needs the voice model. */
const full: ClipStore = { find: async () => ({ startsMs: Array.from({ length: 99 }, (_, i) => i * 10), durationMs: 4000 }), save: async () => {}, allow: async () => {} };
const read = (text: string, readings: ReadingEntry[] = [], manner: { voice: string; pace: 'normal' | 'slow' } = how) => voiceCard({ text, readings, lang: 'ja' }, manner, full);

describe('voiceCard', () => {
  it('voices again only the cards that say the taught word', async () => {
    const before = [await read('水上の 橋をわたれば 学校だ'), await read('雨あがり みどりの山が 近くなる')];
    const after = [await read('水上の 橋をわたれば 学校だ', [minakami]), await read('雨あがり みどりの山が 近くなる', [minakami])];
    expect(after[0].key).not.toBe(before[0].key);
    expect(after[1].key).toBe(before[1].key);
    expect(after.map((clip) => clip.applied)).toEqual([['水上'], []]);
  });
  it('is named by its sounds: two spellings of one card share a clip', async () => {
    expect((await read('ミナカミの橋')).key).toBe((await read('水上の橋', [minakami])).key);
    expect((await read('水上の橋', [minakami], { voice: 'yuki', pace: 'slow' })).key).not.toBe((await read('水上の橋', [minakami])).key);
    expect((await read('水上の橋', [minakami], { voice: 'aoi', pace: 'normal' })).key).not.toBe((await read('水上の橋', [minakami])).key);
  });
  it('says how each word is read now, and which of them the town taught', async () => {
    const { spans, url, key } = await read('水上の橋', [minakami]);
    expect(spans.map((s) => [s.text, s.says, !!s.taught])).toEqual([
      ['水上', 'みなかみ', true],
      ['の', 'の', false],
      ['橋', 'はし', false],
    ]);
    expect(url).toBe(`/api/clip/${key}.mp3`);
  });
  it('voices nothing when the allowance is spent', async () => {
    const spent: ClipStore = {
      find: async () => null,
      save: async () => expect.unreachable(),
      allow: async () => {
        throw new Error('limit');
      },
    };
    await expect(voiceCard({ text: '水上の橋', readings: [], lang: 'ja' }, how, spent)).rejects.toThrow('limit');
  });

  it.skipIf(!existsSync(path.join(process.cwd(), 'voice-model', 'ready')))('voices a card once and finds it the next time', async () => {
    const kept = new Map<string, Recording>();
    const store: ClipStore = { find: async (key) => kept.get(key) ?? null, save: async (key, _voice, clip) => void kept.set(key, clip), allow: async () => {} };
    const first = await voiceCard({ text: '水上の橋', readings: [minakami], lang: 'ja' }, how, store);
    const second = await voiceCard({ text: '水上の橋', readings: [minakami], lang: 'ja' }, how, store);
    expect([first.fresh, second.fresh]).toEqual([true, false]);
    expect(second.spans).toEqual(first.spans);
    expect(kept.size).toBe(1);
  });
});
