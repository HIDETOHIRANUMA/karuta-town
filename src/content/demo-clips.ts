// Voice clips for the landing-page demo: made once with Amazon Polly by
// scripts/make-demo-clips.ts and served as static files, so the demo never wakes the backend.

import type { Clip } from '@/components/voice/useClipPlayer';
import generated from './demo-clips.json';

const CLIPS = generated as Record<string, Clip>;

export function demoClipKey(deck: string, letter: string, fixed: boolean): string {
  return `${deck}:${letter}:${fixed ? 'fixed' : 'raw'}`;
}

/** Word timings without audio, used only until the real clips are made (and by the fake backend). */
export function timingClip(key: string, text: string, lang: 'ja' | 'en'): Clip {
  const seg = new Intl.Segmenter(lang, { granularity: 'word' });
  const spans: Clip['spans'] = [];
  let t = 80;
  for (const s of seg.segment(text)) {
    if (!s.isWordLike) {
      if (/\s/.test(s.segment)) t += lang === 'ja' ? 260 : 180;
      continue;
    }
    spans.push({ start: s.index, end: s.index + s.segment.length, timeMs: t, text: s.segment });
    t += (lang === 'ja' ? 150 : 90) * [...s.segment].length + 120;
  }
  return { key, url: null, spans, durationMs: t + 200 };
}

export function demoClip(deck: string, letter: string, fixed: boolean, text: string, lang: 'ja' | 'en'): Clip {
  const key = demoClipKey(deck, letter, fixed);
  return CLIPS[key] ?? timingClip(key, text, lang);
}
