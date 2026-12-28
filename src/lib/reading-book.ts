// The town's reading book: words the town says its own way, kept with the deck.
// One matcher serves the voice, the furigana on printed cards and the "which cards change"
// count, so the paper and the voice always agree.

export type Lang = 'ja' | 'en';

export type ReadingEntry = { surface: string; reading: string };

export type ReadingSegment = { text: string; reading?: string };

const MAX_SURFACE = 24;
const MAX_READING = 48;

/** A reading as people type or paste it: half-width kana, curly quotes, a dictionary's dots, accents and ə. */
export function tidyReading(lang: Lang, reading: string): string {
  const r = reading.normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (lang === 'ja') return r;
  return r
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/ə(?=r)/g, 'e')
    .replace(/ə/g, 'uh')
    .replace(/[‘’`´]/g, "'")
    .replace(/\.(?= |$)/g, '')
    .replace(/[\u2010-\u2015·•.]+/g, '-')
    .replace(/^["“”' -]+|["“”' -]+$/g, '');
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

/** "Houston's" is Houston: a name keeps its reading when it owns something. */
export const OWNER = /^['’]s(?![\p{L}\p{N}])/iu;
const WORD_GOES_ON = /^['’]?[\p{L}\p{N}]/u;
const INSIDE_A_WORD = /[\p{L}\p{N}]['’]?$/u;

function matchesAt(text: string, i: number, surface: string, lang: Lang): boolean {
  if (lang === 'ja') return text.startsWith(surface, i);
  if (text.slice(i, i + surface.length).toLowerCase() !== surface.toLowerCase()) return false;
  const after = text.slice(i + surface.length);
  return !INSIDE_A_WORD.test(text.slice(Math.max(0, i - 2), i)) && (!WORD_GOES_ON.test(after) || OWNER.test(after));
}

/** The card text cut into plain runs and reading-book words: longest first, whole words in English. */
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

/** The reading-book words a card uses, as the book spells them, in the order they appear. */
export function surfacesUsed(text: string, entries: ReadingEntry[], lang: Lang): string[] {
  const used = segmentReadings(text, entries, lang).filter((s) => s.reading !== undefined);
  const spelled = new Map(entries.map((e) => [e.surface.trim().toLowerCase(), e.surface.trim()]));
  return [...new Set(used.map((s) => spelled.get(s.text.toLowerCase()) ?? s.text))];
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
