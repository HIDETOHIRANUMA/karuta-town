import 'server-only';
import type { Lang } from '@/lib/reading-book';
import { VOICES, type Voice } from '@/lib/types';
import { check, serviceClient } from './backend';
import { LIMITS } from './env';
import { thisMonth, today } from './limits';

const mean = (all: number[]): number => (all.length ? Math.round(all.reduce((a, b) => a + b, 0) / all.length) : 0);

/** How much of the free allowances the app has used, for the log of the daily job. Counts only: nothing anyone wrote. */
export async function usageReport() {
  const db = serviceClient();
  const [spent, newest, photos, sandboxes, counted] = await Promise.all([
    db.from('usage_counters').select('count').eq('subject', 'all').eq('kind', 'voice-ms').eq('period', thisMonth()).maybeSingle<{ count: number }>(),
    db.from('voice_clips').select('voice, cpu_ms, duration_ms').order('created_at', { ascending: false }).limit(500),
    db.from('photos').select('id', { count: 'exact', head: true }),
    db.from('decks').select('id', { count: 'exact', head: true }).eq('is_sandbox', true),
    db.from('usage_counters').select('subject').like('subject', 'ip:%').eq('period', today()).limit(1000),
  ]);
  const clips = check(newest, 'newest clips') as { voice: Voice; cpu_ms: number; duration_ms: number }[];
  const newestClips = (lang: Lang) => {
    const own = clips.filter((c) => VOICES[lang].includes(c.voice));
    return { count: own.length, processorMs: mean(own.map((c) => c.cpu_ms)), speechMs: mean(own.map((c) => c.duration_ms)) };
  };
  return {
    voicingMinutes: Math.round((spent.data?.count ?? 0) / 6_000) / 10,
    ofMinutes: LIMITS.voiceMsMonth / 60_000,
    newestClips: { en: newestClips('en'), ja: newestClips('ja') },
    photos: photos.count,
    sandboxDecks: sandboxes.count,
    addressesToday: new Set((check(counted, 'addresses') as { subject: string }[]).map((c) => c.subject)).size,
  };
}
