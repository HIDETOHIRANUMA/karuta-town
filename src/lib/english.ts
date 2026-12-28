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

/** Estimated syllables in one English word. */
export function wordSyllables(raw: string): number {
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
  return Math.max(1, groups ? groups.length : 0);
}

export function syllableCount(text: string): number {
  return text
    .split(/[^A-Za-z'\u2019]+/)
    .filter(Boolean)
    .reduce((sum, w) => sum + wordSyllables(w), 0);
}

/**
 * Syllables per line. A card marks its lines with " / "; without one, the lines are
 * guessed at commas, dashes and line breaks.
 */
export function syllableGroups(text: string): number[] {
  const breaks = text.includes('/') ? /[\n/]+/ : /[,;:\u2013\u2014\n]+/;
  return text
    .split(breaks)
    .map((part) => syllableCount(part))
    .filter((n) => n > 0);
}
