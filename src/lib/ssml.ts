// The town's reading book, compiled into SSML for Amazon Polly.
//
// Polly can store pronunciation lexicons, but only 100 per account in each Region, so one lexicon per
// deck would cap the app at 100 towns. Instead each deck keeps its readings in Postgres
// and every card is compiled into SSML when it is voiced:
//   Japanese  <phoneme alphabet="x-amazon-yomigana" ph="みなかみ">水上</phoneme>
//   English   <sub alias="ver sails">Versailles</sub>
// The compiler also records, for every character of the SSML, which character of the
// card it came from, so Polly's speech marks can be mapped back onto the card text.

export type Lang = 'ja' | 'en';

export type ReadingEntry = { surface: string; reading: string };

export type SpeakOptions = {
  lang: Lang;
  /** "slow" reads at 85%, the pace of a karuta reader at a table full of children. */
  pace?: 'normal' | 'slow';
  /** Pause between the phrases of a Japanese card, written as spaces in the card. */
  phrasePauseMs?: number;
};

export type CompiledSpeech = {
  ssml: string;
  /** Reading-book surfaces this card used, in the order they first appear. */
  applied: string[];
  /** For each UTF-16 index of `ssml`: the index in the card text it came from, or -1 for markup. */
  sourceIndex: Int32Array;
};

const MAX_SURFACE = 24;
const MAX_READING = 48;

export function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);
}

/** A reading for a Japanese deck must be kana; for an English deck, letters spelled the way they sound. */
export function isValidReading(lang: Lang, reading: string): boolean {
  const r = reading.trim();
  if (!r || r.length > MAX_READING) return false;
  if (lang === 'ja') return /^[\u3041-\u3096\u30a1-\u30fa\u30fcー\s]+$/u.test(r);
  return /^[A-Za-z][A-Za-z' -]*$/.test(r);
}

export function isValidSurface(surface: string): boolean {
  const s = surface.trim();
  return s.length > 0 && s.length <= MAX_SURFACE && !/[<>&"]/.test(s);
}

function normalizeEntries(entries: ReadingEntry[]): ReadingEntry[] {
  const seen = new Set<string>();
  const out: ReadingEntry[] = [];
  for (const e of entries) {
    const surface = e.surface.trim();
    const reading = e.reading.trim();
    if (!isValidSurface(surface) || !reading) continue;
    const key = surface.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ surface, reading });
  }
  // Longest first, so 上水上 wins over 水上 and "New Berlin" over "Berlin".
  return out.sort((a, b) => b.surface.length - a.surface.length);
}

const WORD_CHAR = /[\p{L}\p{N}'’]/u;

function matchesAt(text: string, i: number, surface: string, lang: Lang): boolean {
  if (lang === 'ja') return text.startsWith(surface, i);
  const piece = text.slice(i, i + surface.length);
  if (piece.toLowerCase() !== surface.toLowerCase()) return false;
  const before = i > 0 ? text[i - 1] : '';
  const after = text[i + surface.length] ?? '';
  return !(before && WORD_CHAR.test(before)) && !(after && WORD_CHAR.test(after));
}

export function compileSpeech(text: string, entries: ReadingEntry[], opts: SpeakOptions): CompiledSpeech {
  const book = normalizeEntries(entries);
  const parts: string[] = [];
  const map: number[] = [];
  const applied: string[] = [];

  const markup = (s: string) => {
    parts.push(s);
    for (let k = 0; k < s.length; k++) map.push(-1);
  };
  const source = (from: number, to: number) => {
    // Escape character by character so every SSML index keeps its source index.
    for (let i = from; i < to; i++) {
      const esc = escapeXml(text[i]);
      parts.push(esc);
      for (let k = 0; k < esc.length; k++) map.push(i);
    }
  };

  markup('<speak>');
  if (opts.pace === 'slow') markup('<prosody rate="85%">');

  const pause = opts.lang === 'ja' ? opts.phrasePauseMs ?? 250 : 0;
  let i = 0;
  while (i < text.length) {
    const hit = book.find((e) => matchesAt(text, i, e.surface, opts.lang));
    if (hit) {
      const end = i + hit.surface.length;
      if (!applied.includes(hit.surface)) applied.push(hit.surface);
      if (opts.lang === 'ja') {
        markup(`<phoneme alphabet="x-amazon-yomigana" ph="${escapeXml(hit.reading)}">`);
        source(i, end);
        markup('</phoneme>');
      } else {
        markup(`<sub alias="${escapeXml(hit.reading)}">`);
        source(i, end);
        markup('</sub>');
      }
      i = end;
      continue;
    }
    // An English verse marks its line breaks with " / ": a pause, never the word "slash".
    if (opts.lang === 'en') {
      const lineBreak = /^\s+\/\s+/u.exec(text.slice(i));
      if (lineBreak) {
        markup(' <break time="300ms"/> ');
        i += lineBreak[0].length;
        continue;
      }
    }
    if (pause > 0 && /[\s\u3000]/u.test(text[i])) {
      let j = i;
      while (j < text.length && /[\s\u3000]/u.test(text[j])) j++;
      source(i, j);
      if (i > 0 && j < text.length) markup(`<break time="${pause}ms"/>`);
      i = j;
      continue;
    }
    // Keep a surrogate pair together.
    const step = text.codePointAt(i)! > 0xffff ? 2 : 1;
    source(i, i + step);
    i += step;
  }

  if (opts.pace === 'slow') markup('</prosody>');
  markup('</speak>');

  return { ssml: parts.join(''), applied, sourceIndex: Int32Array.from(map) };
}

/** Billed characters, roughly: Polly bills the text, not the markup (an escaped "&" is one character). */
export function billedCharacters(compiled: CompiledSpeech): number {
  let n = 0;
  let last = -1;
  for (const v of compiled.sourceIndex) {
    if (v >= 0 && v !== last) n++;
    if (v >= 0) last = v;
  }
  return n;
}

export type ReadingSegment = { text: string; reading?: string };

/**
 * The card text cut into plain runs and reading-book words, with the same longest-first,
 * whole-word matching the voice uses. Printed cards show these words with furigana,
 * so the paper card and the voice always agree.
 */
export function segmentReadings(text: string, entries: ReadingEntry[], lang: Lang): ReadingSegment[] {
  const book = normalizeEntries(entries);
  const out: ReadingSegment[] = [];
  let plain = '';
  let i = 0;
  while (i < text.length) {
    const hit = book.find((e) => matchesAt(text, i, e.surface, lang));
    if (hit) {
      if (plain) out.push({ text: plain });
      plain = '';
      out.push({ text: text.slice(i, i + hit.surface.length), reading: hit.reading });
      i += hit.surface.length;
      continue;
    }
    plain += text[i];
    i++;
  }
  if (plain) out.push({ text: plain });
  return out;
}

/** Whether a card would read this surface with the reading book (same matching as the voice). */
export function usesSurface(text: string, surface: string, lang: Lang): boolean {
  const s = surface.trim();
  if (!s) return false;
  for (let i = 0; i <= text.length - s.length; i++) {
    if (matchesAt(text, i, s, lang)) return true;
  }
  return false;
}
