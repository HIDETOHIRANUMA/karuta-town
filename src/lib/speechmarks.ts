// Polly speech marks → word spans on the card text.
//
// Speech marks give each word's start and end as byte offsets (UTF-8) into the text
// Polly was sent, here the SSML. A Japanese kana or kanji is 3 bytes, so offsets have to
// be turned into string indices first, and then from SSML indices back into card text
// indices with the map compileSpeech() keeps. The same spans drive two things:
// the word highlight while a card is read, and the exact word a child taps to fix.

import type { CompiledSpeech } from './ssml';

export type SpeechMark = {
  time: number;
  type: 'sentence' | 'word' | 'viseme' | 'ssml';
  start: number;
  end: number;
  value: string;
};

export type WordSpan = {
  /** Index in the card text (UTF-16), inclusive. */
  start: number;
  /** Index in the card text (UTF-16), exclusive. */
  end: number;
  /** When Polly starts saying it, in milliseconds. */
  timeMs: number;
  text: string;
};

/** Polly returns one JSON object per line. */
export function parseSpeechMarks(jsonLines: string): SpeechMark[] {
  const marks: SpeechMark[] = [];
  for (const line of jsonLines.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const m = JSON.parse(trimmed) as SpeechMark;
      if (typeof m.time === 'number' && typeof m.start === 'number' && typeof m.end === 'number') marks.push(m);
    } catch {
      // A broken line is skipped; the highlight just misses that word.
    }
  }
  return marks;
}

/** For each UTF-8 byte offset of `s` that starts a character, the UTF-16 index of that character. */
export function byteToIndexMap(s: string): Map<number, number> {
  const map = new Map<number, number>();
  let byte = 0;
  let i = 0;
  while (i < s.length) {
    const cp = s.codePointAt(i)!;
    map.set(byte, i);
    byte += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
    i += cp > 0xffff ? 2 : 1;
  }
  map.set(byte, s.length);
  return map;
}

function nearestIndex(map: Map<number, number>, byte: number, direction: 1 | -1, limit: number): number {
  for (let b = byte; b >= 0 && b <= limit; b += direction) {
    const v = map.get(b);
    if (v !== undefined) return v;
  }
  return direction === 1 ? map.get(limit) ?? 0 : 0;
}

export function wordSpans(compiled: CompiledSpeech, marks: SpeechMark[], cardText: string): WordSpan[] {
  const { ssml, sourceIndex } = compiled;
  const map = byteToIndexMap(ssml);
  const totalBytes = Math.max(...map.keys());
  const spans: WordSpan[] = [];

  for (const mark of marks) {
    if (mark.type !== 'word') continue;
    const from = nearestIndex(map, mark.start, -1, totalBytes);
    const to = nearestIndex(map, mark.end, 1, totalBytes);
    let start = -1;
    let end = -1;
    for (let k = from; k < to; k++) {
      const src = sourceIndex[k];
      if (src < 0) continue;
      if (start < 0 || src < start) start = src;
      if (src + 1 > end) end = src + 1;
    }
    if (start < 0) continue;
    // Keep a surrogate pair whole.
    if (end < cardText.length && /[\udc00-\udfff]/.test(cardText[end] ?? '')) end++;
    spans.push({ start, end, timeMs: mark.time, text: cardText.slice(start, end) });
  }

  spans.sort((a, b) => a.timeMs - b.timeMs || a.start - b.start);
  return spans.filter((s, idx) => idx === 0 || s.start !== spans[idx - 1].start || s.end !== spans[idx - 1].end);
}

/** The span being spoken at a moment of playback. */
export function spanAt(spans: WordSpan[], ms: number): WordSpan | null {
  let current: WordSpan | null = null;
  for (const s of spans) {
    if (s.timeMs <= ms) current = s;
    else break;
  }
  return current;
}
