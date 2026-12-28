import { createHash } from 'node:crypto';
import { compileSpeech, billedCharacters, type CompiledSpeech, type Lang, type ReadingEntry } from '../ssml';
import { parseSpeechMarks, wordSpans, type WordSpan } from '../speechmarks';

export type VoicedClip = { key: string; url: string; spans: WordSpan[]; durationMs: number; applied: string[]; fresh: boolean; chars: number };

export type VoiceDeps = {
  exists: (key: string) => Promise<boolean>;
  getText: (key: string) => Promise<string | null>;
  put: (key: string, body: Uint8Array | string, type: string) => Promise<void>;
  readUrl: (key: string) => Promise<string>;
  /** Audio and word speech marks; billed is Polly's own character count for both requests, when it gives one. */
  synthesize: (ssml: string, voice: string) => Promise<{ audio: Uint8Array; marks: string; billed?: number }>;
  /** Called before Polly is asked, to count it against the day's limits. Throws to refuse. */
  beforeSynthesis: (chars: number) => Promise<void>;
  /** Called after a new clip is stored, with the characters Polly billed for it (audio and speech marks together). */
  afterSynthesis: (key: string, billed: number) => Promise<void>;
};

/** Version of the clip format: bump it to re-voice everything once. */
const FORMAT = 'kt1';

export function clipKey(voice: string, ssml: string): string {
  return createHash('sha256').update(`${FORMAT}|${voice}|neural|${ssml}`).digest('hex');
}

/** Where each word of the card is in the clip, and how long the clip runs, from Polly's speech marks. */
export function clipTimings(compiled: CompiledSpeech, marksText: string, cardText: string): { spans: WordSpan[]; durationMs: number } {
  const marks = parseSpeechMarks(marksText);
  const last = marks.reduce((m, x) => Math.max(m, x.time), 0);
  return { spans: wordSpans(compiled, marks, cardText), durationMs: last + 900 };
}

/**
 * Voice a card with its deck's reading book. The SSML is compiled every time; its hash names
 * the clip, so a clip is made once per wording and reading book, and teaching one reading
 * re-voices only the cards whose SSML it changed.
 */
export async function voiceCard(
  input: { text: string; readings: ReadingEntry[]; lang: Lang; voice: string; pace: 'normal' | 'slow' },
  deps: VoiceDeps,
): Promise<VoicedClip> {
  const compiled = compileSpeech(input.text, input.readings, { lang: input.lang, pace: input.pace });
  const key = clipKey(input.voice, compiled.ssml);
  const audioKey = `audio/${key}.mp3`;
  const marksKey = `audio/${key}.marks`;
  const chars = billedCharacters(compiled);

  let marksText = (await deps.exists(audioKey)) ? await deps.getText(marksKey) : null;
  const fresh = marksText === null;
  if (marksText === null) {
    await deps.beforeSynthesis(chars);
    const out = await deps.synthesize(compiled.ssml, input.voice);
    // Marks first: a clip counts as made once its audio exists.
    await deps.put(marksKey, out.marks, 'application/x-ndjson');
    await deps.put(audioKey, out.audio, 'audio/mpeg');
    // Polly's own count when it gives one; otherwise the estimate, once for each request.
    await deps.afterSynthesis(key, out.billed ?? chars * 2);
    marksText = out.marks;
  }

  const { spans, durationMs } = clipTimings(compiled, marksText, input.text);
  return { key, url: await deps.readUrl(audioKey), spans, durationMs, applied: compiled.applied, fresh, chars };
}
