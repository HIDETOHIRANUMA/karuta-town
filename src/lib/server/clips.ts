import 'server-only';
import type { Recording } from '../reader';
import { check, serviceClient } from './backend';
import { LIMITS } from './env';
import { addressOf, count, spend, thisMonth } from './limits';
import type { ClipStore } from './voice';

/** The stand-in backend (KT_FAKE_BACKEND=1) keeps its clips in memory, one map for every route. */
const memory = ((globalThis as { ktClips?: Map<string, Recording> }).ktClips ??= new Map());
const standIn = process.env.KT_FAKE_BACKEND === '1';

/**
 * A clip goes sixty days after the day noted on it. Asking for it notes a new day, once the old
 * one is thirty days back: a clip in use stays, and listening is nearly always one read.
 */
const DAYS_KEPT = 60;
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);

/** Who a new clip counts against: a signed-in writer, or a visitor by their address. */
type Listener = { user?: string; deck?: string; visitor?: Request };

export function clipStore({ user, deck, visitor }: Listener): ClipStore {
  if (standIn) {
    return { find: async (key) => memory.get(key) ?? null, save: async (key, _voice, clip) => void memory.set(key, clip), allow: async () => {} };
  }
  return {
    async find(key) {
      const { data } = await serviceClient().from('voice_clips').select('starts_ms, duration_ms, last_used').eq('key', key).maybeSingle<{ starts_ms: number[]; duration_ms: number; last_used: string }>();
      if (data && data.last_used < daysAgo(DAYS_KEPT / 2)) await serviceClient().from('voice_clips').update({ last_used: daysAgo(0) }).eq('key', key);
      return data && { startsMs: data.starts_ms, durationMs: data.duration_ms };
    },
    async save(key, voice, clip) {
      const row = { key, voice, audio: Buffer.from(clip.audio).toString('base64'), starts_ms: clip.startsMs, duration_ms: clip.durationMs, cpu_ms: clip.cpuMs };
      // Two people can ask for one new clip at the same moment: the first copy stays.
      const { error } = await serviceClient().from('voice_clips').upsert(row, { onConflict: 'key', ignoreDuplicates: true });
      check({ data: true, error }, 'clip');
      await count('all', 'voice-ms', thisMonth(), clip.cpuMs);
    },
    async allow() {
      if (user) await spend(`user:${user}`, 'voice', LIMITS.voicePerUser);
      if (visitor) await spend(addressOf(visitor), 'voice', LIMITS.listenPerIp);
      if (deck) await spend(`deck:${deck}`, 'voice', LIMITS.voicePerDeck);
      await spend('all', 'voice', LIMITS.voiceAll);
      await spend('all', 'voice-ms', LIMITS.voiceMsMonth, thisMonth());
    },
  };
}

export async function clipAudio(key: string): Promise<Uint8Array | null> {
  if (standIn) return memory.get(key)?.audio ?? null;
  const { data } = await serviceClient().from('voice_clips').select('audio').eq('key', key).maybeSingle<{ audio: string }>();
  return data && Buffer.from(data.audio, 'base64');
}

/** Clips nobody has asked for in a month or two. A card that wants one again is voiced once more. */
export async function dropOldClips(): Promise<number> {
  return (check(await serviceClient().from('voice_clips').delete().lt('last_used', daysAgo(DAYS_KEPT)).select('key'), 'old clips') as unknown[]).length;
}
