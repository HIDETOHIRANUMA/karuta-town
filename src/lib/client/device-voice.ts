'use client';

// When the reader can't voice a card (the month's allowance is used up, or the network is
// down), the voice built into the visitor's own device reads it. It gets the town's reading
// book too, written into the words, so the names still come out right.

import type { Clip } from '@/components/voice/useClipPlayer';
import { segmentReadings, type Lang, type ReadingEntry } from '@/lib/reading-book';

const speech = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);
// Chrome loads its list of voices only once somebody has asked for it.
speech()?.getVoices();

/** A voice that is really on the device. Some browsers list others too, which send what they read to a company's server. */
export function deviceVoice(lang: Lang): SpeechSynthesisVoice | null {
  const own = (speech()?.getVoices() ?? []).filter((voice) => voice.localService && voice.lang.toLowerCase().startsWith(lang));
  return own.find((voice) => voice.default) ?? own.find((voice) => /^(en.us|ja.jp)$/i.test(voice.lang)) ?? own[0] ?? null;
}

export const canSpeakOnDevice = (lang: Lang) => deviceVoice(lang) !== null;

/** "HOW-stuhn" is a spelling for the reader; a device voice does better with "how stuhn". */
const forDevice = (reading: string, lang: Lang) => (lang === 'en' ? reading.toLowerCase().replaceAll('-', ' ') : reading);

/** Words and roughly when each is said, for a card nobody has timed. */
export function roughClip(key: string, text: string, lang: Lang): Clip {
  const spans: Clip['spans'] = [];
  let t = 80;
  for (const s of new Intl.Segmenter(lang, { granularity: 'word' }).segment(text)) {
    if (!s.isWordLike) {
      if (/\s/.test(s.segment)) t += lang === 'ja' ? 420 : 40;
      if (s.segment === '/') t += 420;
      continue;
    }
    spans.push({ start: s.index, end: s.index + s.segment.length, timeMs: t, text: s.segment });
    t += (lang === 'ja' ? 190 : 75) * [...s.segment].length + 110;
  }
  return { key, url: null, spans, durationMs: t + 250 };
}

export function deviceClip(text: string, readings: ReadingEntry[], lang: Lang): Clip {
  const said = segmentReadings(text, readings, lang).map((s) => (s.reading ? forDevice(s.reading, lang) : s.text));
  const words = said.join('').replace(/\s+\/\s+/g, ', ').replace(lang === 'ja' ? /\s+/g : /$^/g, '、');
  return { ...roughClip(`device:${words}`, text, lang), device: { words, lang } };
}
