import { describe, expect, it, vi } from 'vitest';
import { clipKey, voiceCard, type VoiceDeps } from '../server/voice-pipeline';

// Polly answers with word marks whose offsets are UTF-8 bytes into the SSML it was sent.
function fakePolly(ssml: string) {
  const enc = new TextEncoder();
  const marks: string[] = [];
  const re = /[一-龯ぁ-ゖァ-ヺ]+/gu;
  let m: RegExpExecArray | null;
  let t = 0;
  // A crude word splitter over the text outside tags is enough to exercise the mapping.
  const textOnly = ssml.replace(/<[^>]+>/g, (tag) => ' '.repeat(tag.length));
  while ((m = re.exec(textOnly))) {
    const start = enc.encode(ssml.slice(0, m.index)).length;
    const end = start + enc.encode(m[0]).length;
    marks.push(JSON.stringify({ time: (t += 300), type: 'word', start, end, value: m[0] }));
  }
  return marks.join('\n');
}

function deps(store: Map<string, Uint8Array | string>, calls: string[]): VoiceDeps {
  return {
    exists: async (k) => store.has(k),
    getText: async (k) => (store.has(k) ? String(store.get(k)) : null),
    put: async (k, b) => void store.set(k, b),
    readUrl: async (k) => `https://bucket.example/${k}`,
    synthesize: async (ssml, voice) => {
      calls.push(`${voice}:${ssml}`);
      return { audio: new Uint8Array([1, 2, 3]), marks: fakePolly(ssml) };
    },
    beforeSynthesis: async () => {},
    afterSynthesis: async () => {},
  };
}

const card = { text: '水上の 橋をわたれば 学校だ', lang: 'ja' as const, voice: 'Kazuha', pace: 'slow' as const };

describe('voiceCard', () => {
  it('voices once, then serves the stored clip', async () => {
    const store = new Map();
    const calls: string[] = [];
    const a = await voiceCard({ ...card, readings: [] }, deps(store, calls));
    const b = await voiceCard({ ...card, readings: [] }, deps(store, calls));
    expect(calls).toHaveLength(1);
    expect(a.fresh).toBe(true);
    expect(b.fresh).toBe(false);
    expect(b.key).toBe(a.key);
    expect(b.url).toBe(`https://bucket.example/audio/${a.key}.mp3`);
  });

  it('re-voices only when the reading book changes what the card says', async () => {
    const store = new Map();
    const calls: string[] = [];
    const before = await voiceCard({ ...card, readings: [] }, deps(store, calls));
    const unrelated = await voiceCard({ ...card, readings: [{ surface: '鷺ノ森', reading: 'さぎのもり' }] }, deps(store, calls));
    const taught = await voiceCard({ ...card, readings: [{ surface: '水上', reading: 'みなかみ' }] }, deps(store, calls));
    expect(unrelated.key).toBe(before.key);
    expect(taught.key).not.toBe(before.key);
    expect(calls).toHaveLength(2);
    expect(calls[1]).toContain('<phoneme alphabet="x-amazon-yomigana" ph="みなかみ">水上</phoneme>');
    expect(taught.applied).toEqual(['水上']);
  });

  it('maps word marks back onto the card text', async () => {
    const clip = await voiceCard({ ...card, readings: [{ surface: '水上', reading: 'みなかみ' }] }, deps(new Map(), []));
    expect(clip.spans.map((s) => s.text)).toEqual(['水上', 'の', '橋をわたれば', '学校だ']);
    expect(clip.spans[0]).toMatchObject({ start: 0, end: 2 });
  });

  it('asks the limits before Polly, and refuses cleanly', async () => {
    const d = deps(new Map(), []);
    d.beforeSynthesis = vi.fn(async () => {
      throw new Error('limit');
    });
    await expect(voiceCard({ ...card, readings: [] }, d)).rejects.toThrow('limit');
  });

  it("records Polly's own billed count, or the estimate for both requests when it gives none", async () => {
    const recorded: number[] = [];
    const counted = deps(new Map(), []);
    counted.synthesize = async (ssml) => ({ audio: new Uint8Array([1]), marks: fakePolly(ssml), billed: 31 });
    counted.afterSynthesis = async (_key, billed) => void recorded.push(billed);
    const a = await voiceCard({ ...card, readings: [] }, counted);
    const silent = deps(new Map(), []);
    silent.afterSynthesis = async (_key, billed) => void recorded.push(billed);
    await voiceCard({ ...card, readings: [] }, silent);
    expect(recorded).toEqual([31, a.chars * 2]);
  });

  it('names clips by voice and SSML', () => {
    expect(clipKey('Kazuha', '<speak>a</speak>')).not.toBe(clipKey('Takumi', '<speak>a</speak>'));
    expect(clipKey('Kazuha', '<speak>a</speak>')).toMatch(/^[0-9a-f]{64}$/);
  });
});
