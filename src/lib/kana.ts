// Japanese kana helpers: letter sets, mora counting and the first-sound rule of karuta.
//
// A karuta deck has one picture card per kana. The reading card that goes with it
// must start with that kana's sound. Voiced sounds count as their plain kana
// (a が card belongs to か), which is how most local decks are written.

export type LetterSet = 'kana44' | 'az26';

export const LETTER_SETS: Record<LetterSet, readonly string[]> = {
  // あ〜わ without を and ん: the 44 cards most Japanese local decks use.
  kana44: [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわ'],
  az26: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
};

export function lettersOf(set: LetterSet): readonly string[] {
  return LETTER_SETS[set];
}

export function isLetterInSet(set: LetterSet, letter: string): boolean {
  return LETTER_SETS[set].includes(letter);
}

/** The letter in the address of a card's page: %E3%81%BF is み. */
export function decodeLetter(part: string | string[] | undefined): string {
  const raw = Array.isArray(part) ? part[0] : (part ?? '');
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

const KATAKANA_START = 0x30a1; // ァ
const KATAKANA_END = 0x30f6; // ヶ
const HIRAGANA_OFFSET = 0x60;

/** Katakana to hiragana. The long-vowel mark ー and everything else stay as they are. */
export function toHiragana(text: string): string {
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if (code >= KATAKANA_START && code <= KATAKANA_END) {
      out += String.fromCodePoint(code - HIRAGANA_OFFSET);
    } else if (ch === 'ヴ') {
      out += 'ゔ';
    } else {
      out += ch;
    }
  }
  return out;
}

/** The plain kana of a voiced or half-voiced one: が→か, ぱ→は, ゔ→う. */
export function baseKana(ch: string): string {
  const decomposed = toHiragana(ch).normalize('NFD');
  // U+3099 and U+309A are the combining dakuten and handakuten.
  return decomposed.replace(/[\u3099\u309a]/g, '').normalize('NFC');
}

const HIRAGANA_RE = /[\u3041-\u3096\u309d\u309e]/u;
const SMALL_KANA = new Set([...'ぁぃぅぇぉゃゅょゎゕゖ']);
const PHRASE_BREAK_RE = /[\s\u3000、。,，．.!！?？・]+/u;

export function isHiragana(ch: string): boolean {
  return HIRAGANA_RE.test(ch);
}

/** True when the text holds only kana, the long-vowel mark, spaces and punctuation. */
export function isKanaOnly(text: string): boolean {
  const hira = toHiragana(text);
  for (const ch of hira) {
    if (isHiragana(ch) || ch === 'ー' || PHRASE_BREAK_RE.test(ch)) continue;
    return false;
  }
  return true;
}

/**
 * Morae in a kana string. Each kana is one mora, small ゃゅょ and small vowels join the
 * kana before them, and っ, ん and ー each count as one. Anything that is not kana is ignored.
 */
export function moraCount(yomi: string): number {
  let count = 0;
  for (const ch of toHiragana(yomi)) {
    if (SMALL_KANA.has(ch)) continue;
    if (isHiragana(ch) || ch === 'ー') count += 1;
  }
  return count;
}

/** Morae per phrase. Phrases are split by spaces (also full-width) and Japanese punctuation. */
export function moraGroups(yomi: string): number[] {
  return toHiragana(yomi)
    .split(PHRASE_BREAK_RE)
    .map((part) => moraCount(part))
    .filter((n) => n > 0);
}

export type Rhythm = {
  groups: number[];
  total: number;
  /** "5・7・5" style label, or the total when the reading has no phrase breaks. */
  label: string;
  /** Which classic shape the reading matches, allowing one extra mora per phrase (字余り). */
  shape: 'five-seven-five' | 'seven-five' | 'free';
  exact: boolean;
};

const SHAPES: { name: Rhythm['shape']; groups: number[] }[] = [
  { name: 'five-seven-five', groups: [5, 7, 5] },
  { name: 'seven-five', groups: [7, 5] },
];

export function rhythmOf(yomi: string): Rhythm {
  const groups = moraGroups(yomi);
  const total = groups.reduce((a, b) => a + b, 0);
  for (const shape of SHAPES) {
    if (groups.length !== shape.groups.length) continue;
    const diffs = groups.map((g, i) => g - shape.groups[i]);
    if (diffs.every((d) => d === 0 || d === 1)) {
      return { groups, total, label: groups.join('・'), shape: shape.name, exact: diffs.every((d) => d === 0) };
    }
  }
  return { groups, total, label: groups.length > 1 ? groups.join('・') : String(total), shape: 'free', exact: false };
}

/** The plain first kana of a reading, or null when it holds no kana. */
export function firstKana(yomi: string): string | null {
  for (const ch of toHiragana(yomi)) {
    if (isHiragana(ch)) return baseKana(ch);
    if (ch === 'ー') return null;
  }
  return null;
}
