// English helpers for A–Z decks: the first letter rule and a syllable estimate.
//
// The syllable count is a heuristic (vowel groups with the usual silent-e fixes).
// It only feeds the rhythm hint under the editor, never a rule that blocks a card.

/** The first letter of the text, upper-cased, skipping quotes and punctuation. */
export function firstLetter(text: string): string | null {
  for (const ch of text) {
    if (/[a-z]/i.test(ch)) return ch.toUpperCase();
    if (/[0-9]/.test(ch)) return null;
  }
  return null;
}

const VOWEL_GROUP = /[aeiouy]+/g;

/** A short word in capitals (AWS, YMCA, OK) is read letter by letter; W is "dub-ul-you". */
function spelledOut(raw: string): number | null {
  if (!/^[A-Z]{2,4}$/.test(raw)) return null;
  return [...raw].reduce((n, ch) => n + (ch === 'W' ? 3 : 1), 0);
}

/**
 * Estimated syllables in one English word. `spellCaps` reads short words in capitals as
 * letters; it is off when the whole verse is in capitals.
 */
export function wordSyllables(raw: string, spellCaps = true): number {
  const spelled = spellCaps ? spelledOut(raw.replace(/['\u2019]s$/, '')) : null;
  if (spelled !== null) return spelled;
  let word = raw.toLowerCase().replace(/[^a-z]/g, '');
  if (!word) return 0;
  if (word.length <= 3) return 1;
  // Silent endings: "-es", "-ed" (but not "-ted", "-ded"), a final "e" (but keep "-le" after a consonant).
  word = word.replace(/(?:[^laeiouy]es|[^tdaeiouy]ed)$/, (m) => m[0]);
  if (/[^aeiouy]le$/.test(word)) {
    // "table", "little": the -le is its own syllable, so leave it.
  } else {
    word = word.replace(/e$/, '');
  }
  word = word.replace(/^y/, '');
  const groups = word.match(VOWEL_GROUP);
  // "idea", "area", "Korea": a final "ea" after a vowel and a consonant is two syllables.
  const split = /[aeiou][^aeiouy]eas?$/.test(word) ? 1 : 0;
  return Math.max(1, (groups ? groups.length : 0) + split);
}

export function syllableCount(text: string, spellCaps = /[a-z]/.test(text)): number {
  return text
    .split(/[^A-Za-z'\u2019]+/)
    .filter(Boolean)
    .reduce((sum, w) => sum + wordSyllables(w, spellCaps), 0);
}

/**
 * Syllables per line. A card marks its lines with " / "; without one, the lines are
 * guessed at commas, dashes and line breaks.
 */
export function syllableGroups(text: string): number[] {
  const breaks = text.includes('/') ? /[\n/]+/ : /[,;:\u2013\u2014\n]+/;
  const spellCaps = /[a-z]/.test(text);
  return text
    .split(breaks)
    .map((part) => syllableCount(part, spellCaps))
    .filter((n) => n > 0);
}
