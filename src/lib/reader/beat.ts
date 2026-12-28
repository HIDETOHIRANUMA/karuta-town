// Where the beat of a name falls when nobody wrote it in capitals: "wah dee nuh" is wah-DEE-nuh.
// Town names mostly follow the old Latin rule. The last syllable but one is loud if it is a full
// one, otherwise the one before it: Arizona, Minnesota, but Michigan, Oregon.
// Tried on 3,890 names from the dictionary with their stress taken off, it finds 83 in 100.

import { SECONDARY, PRIMARY, isVowel } from './sounds';

/** A syllable, and how much it asks for the beat: 0 "uh", 1 "ih", 2 "bee" or "kan", 3 what an everyday word says loudest. */
export type Syllable = { sounds: string; weight: 0 | 1 | 2 | 3 };

/** Endings that never take the beat away from the name in front of them, by their number of syllables. */
const ENDINGS: [RegExp, number][] = [
  [/(?:bury|boro|borough|berry|haven)$/i, 2],
  [/(?:ville|field|b[ue]rgh?|wood|port|town|dale|view|side|brook|ford|land|ton|son|ham|shire|mouth|wick|worth|stead|stock|bridge|burne?|well|man|ley|low|by|hills?|grove)$/i, 1],
];
/** Last sounds that take the beat in a name of two syllables: Rangoon, Marquette, Toulon. */
const LOUD_ENDS = /(?:[uYɔ]n|[æA]l|ɛt)$/;

export function weigh(typed: string, sounds: string, next: string | undefined): Syllable['weight'] {
  const plain = [...sounds].filter((c) => c !== PRIMARY && c !== SECONDARY);
  const at = plain.findIndex(isVowel);
  const vowel = plain[at];
  const closed = at < plain.length - 1;
  const last = next === undefined;
  // "uh", "luh", "er", and the un, us and ton at the end of a name.
  if (typed === 'a' || /^uh|uh$/.test(typed) || (vowel === 'ə' && !closed) || (vowel === 'ə' && plain.length === at + 2) || (last && 'ʌɐə'.includes(vowel))) return 0;
  // "tum" in "atumwa" is a full syllable, "tuhm" is not.
  if (vowel === 'ʌ' && closed && !last && !typed.includes('uh')) return 2;
  const bare = at === 0 && 'ɛɪʌ'.includes(vowel);
  const leans = !closed && 'iu'.includes(vowel) && !last && isVowel([...next].find((c) => c !== PRIMARY && c !== SECONDARY) ?? '');
  return bare || leans || 'ʌəɐ'.includes(vowel) || (vowel === 'ɪ' && !closed) ? 1 : 2;
}

/** How many of the last syllables are such an ending: one in Hanlontown. ("Deland" is duh-LAND all the same.) */
export function endingOf(all: Syllable[], surface: string): number {
  return ENDINGS.find(([ending, n]) => ending.test(surface) && (all.length > n + 1 || (all.length === n + 1 && all[0].weight > 0)))?.[1] ?? 0;
}

export function beatOf(all: Syllable[], surface: string): number {
  const w = all.slice(0, all.length - endingOf(all, surface)).map((s) => s.weight);
  const n = w.length;
  if (n < 2) return 0;
  if (n === 2) return w[1] >= 2 && (w[0] === 0 || LOUD_ENDS.test(all[1].sounds)) ? 1 : 0;
  // Minneapolis, Annapolis.
  if (/[ao]polis$/i.test(surface)) return n - 3;
  if (w[n - 2] >= 2) return n - 2;
  if (w[n - 3]) return n - 3;
  if (n > 3 && w[n - 4]) return n - 4;
  return w[n - 2] ? n - 2 : n - 3;
}
