// The spelling people use to tell each other how a name is said: "HOW-stuhn", "ver sails".
// It works both ways. The app shows how the voice says a word now (respelling.ts), the town
// types how it should sound (respelled.ts), and both use this key:
//
//   ay say   ee see   y/eye my    oh go    oo too   ow now   oy boy    a cat   e/eh bed
//   i/ih sit   ah father   aw law   uh about, sun   uu book   ar, or, er, air, eer
//   ch, sh, zh (vision), th (thin), dh (then), ng, and the stressed part in CAPITALS

import { claps } from './claps';
import type { EnglishLexicon } from './english-lexicon';
import { isVowel } from './sounds';

const VOWEL_KEY: [string, string][] = [
  ['eigh', 'A'], ['igh', 'I'], ['eye', 'I'], ['eau', 'O'],
  ['air', 'ɛɹ'], ['aer', 'ɛɹ'], ['eer', 'ɪɹ'], ['ear', 'ɪɹ'], ['ier', 'ɪɹ'], ['ire', 'Iəɹ'], ['ore', 'ɔɹ'], ['oar', 'ɔɹ'], ['our', 'ɔɹ'], ['oor', 'ʊɹ'], ['uur', 'ʊɹ'],
  ['ahr', 'ɑɹ'], ['ar', 'ɑɹ'], ['or', 'ɔɹ'], ['er', 'əɹ'], ['ir', 'əɹ'], ['ur', 'əɹ'],
  ['ah', 'ɑ'], ['aa', 'ɑ'], ['aw', 'ɔ'], ['au', 'ɔ'], ['ay', 'A'], ['ai', 'A'], ['ae', 'A'],
  ['eh', 'ɛ'], ['ee', 'i'], ['ea', 'i'], ['ey', 'i'], ['ei', 'i'], ['ie', 'i'], ['ih', 'ɪ'],
  ['oh', 'O'], ['oa', 'O'], ['oe', 'O'], ['ook', 'ʊk'], ['oo', 'u'], ['ew', 'u'], ['eu', 'u'], ['ue', 'u'], ['ui', 'u'], ['ow', 'W'], ['ou', 'W'], ['oy', 'Y'], ['oi', 'Y'],
  ['uh', 'ʌ'], ['uu', 'ʊ'],
];
/** A single vowel letter: short before a consonant, long at the end of its part. */
const SHORT: Record<string, string> = { a: 'æ', e: 'ɛ', i: 'ɪ', o: 'ɑ', u: 'ʌ', y: 'I' };
/** (ɐ stands for an a that is "ah" with stress and "uh" without: LAH-ma, VEE-enna.) */
const LONG: Record<string, string> = { a: 'ɐ', e: 'i', i: 'i', o: 'O', u: 'u', y: 'I' };
/** "roze", "vile": the silent e that makes a vowel say its name. */
const NAMED: Record<string, string> = { a: 'A', e: 'i', i: 'I', o: 'O', u: 'u', y: 'I' };

const CONSONANT_KEY: [string, string][] = [
  ['tch', 'ʧ'], ['dge', 'ʤ'], ['chr', 'kɹ'], ['sch', 'sk'], ['nx', 'ŋks'], ['tz', 'ts'],
  ['ch', 'ʧ'], ['sh', 'ʃ'], ['zh', 'ʒ'], ['th', 'θ'], ['dh', 'ð'], ['ph', 'f'], ['wh', 'w'], ['ck', 'k'], ['kh', 'k'], ['gh', 'ɡ'], ['nk', 'ŋk'], ['ng', 'ŋ'], ['qu', 'kw'],
  ['j', 'ʤ'], ['g', 'ɡ'], ['r', 'ɹ'], ['y', 'j'], ['x', 'ks'], ['q', 'k'],
];

/** One part of a respelling by the key alone: "stuhn" → stʌn. */
export function byKey(written: string, last = true): string {
  // "wren", "knee"; "lye", "EE-lye"
  let part = written.replace(/^(?:w(?=r)|k(?=n))/, '').replace(/(?<=[^aeiouy]y)e$/, '');
  let named = -1;
  // A last e is silent behind a consonant that has a vowel before it: "noose", "boyce", "ville", "tale".
  const silent = /^(.*?(?:y(?=[aeiou]))?)([aeiouy]+)([^aeiouy]+)e(s?)$/.exec(part);
  if (silent) {
    const [, head, vowel, coda, s] = silent;
    if (/^(?:[bcdfgjklmnpqrstvxz]|th|sh|ch)$/.test(coda) && vowel.length === 1) named = head.length;
    part = head + vowel + coda.replace(/^c$/, 'ss').replace(/^s$/, vowel.length === 1 && vowel !== 'a' ? 'z' : 'ss').replace(/([^d]|^)g$/, '$1j') + (coda === 'dg' ? 'e' : '') + s;
  }
  // "KLEM-ins", "RUN-els": an s behind these is a z.
  if (last) part = part.replace(/(?<=[bdglmnrv])s$/, 'z');
  let out = '';
  for (let i = 0; i < part.length; ) {
    if (i === named) {
      // "buke", "mute"
      out += part[i] === 'u' && /[bfhkmpv]$/.test(out) ? 'ju' : NAMED[part[i]];
      i++;
      continue;
    }
    const vowelAhead = /[aeiou]/.test(part[i + 1] ?? '');
    if (/[aeiou]/.test(part[i]) || (part[i] === 'y' && !vowelAhead)) {
      const key = VOWEL_KEY.find(([spelled]) => part.startsWith(spelled, i));
      if (key) {
        // "pew" and "hue" begin with a y, "war" is no "are", "byook" is no "book".
        if (/^(?:ew|eu|ue)$/.test(key[0]) && /[bfhkmpv]$/.test(out)) out += `j${key[1]}`;
        else if (key[0] === 'ar' && out.endsWith('w')) out += 'ɔɹ';
        else if (key[0] === 'ook' && out.endsWith('j')) out += 'uk';
        else out += key[1];
        i += key[0].length;
        // "burra": the r is there once.
        if (key[1].endsWith('ɹ') && part[i] === 'r') i++;
      } else {
        const rest = part.slice(i);
        // "ball", "bald", "old", "wash"
        if (/^al(?:[dkt]|l$)/.test(rest)) out += 'ɔ';
        else if (/^ol[bdkmst]/.test(rest)) out += 'O';
        else if (/^a(?:[bdlpst]|n(?![gk]))/.test(rest) && out.endsWith('w')) out += 'ɑ';
        else out += (rest.length > 1 ? SHORT : LONG)[part[i]];
        i++;
      }
      continue;
    }
    const key = CONSONANT_KEY.find(([spelled]) => part.startsWith(spelled, i));
    if (key) {
      out += key[1];
      i += key[0].length;
    } else if (/[a-z]/.test(part[i])) {
      out += part[i] === 'c' ? (/[eiy]/.test(part[i + 1] ?? '') ? 's' : 'k') : part[i];
      // A doubled consonant is one sound: "Kissimmee".
      i += part[i + 1] === part[i] ? 2 : 1;
    } else {
      i++;
    }
  }
  return out;
}

/** Spellings that only a respelling uses, or that always sound the same ("TUR-key"). */
export const KEYED = /uh|ah|oh|eh|ih|aw|ay|ee|oy|uu|zh|dh|eye|(?<![aeiou])ur$/;
/** Small words that people do put into a name, against the key: "DEL-hi". */
const MEANT: Record<string, string> = { anna: 'ˈænə', hi: 'hˈI', i: 'ˈI', john: 'ʤˈɑn', leigh: 'lˈi', u: 'jˈu' };
/** And words of the dictionary that nobody means by a piece of a name: not dal the lentils in "DAL-us", not then in "AY-thens". */
const NOT_MEANT = new Set('beth brut chi crus cum dal dos gib has hir his hom hon kris lur mic moe moi mot pas pes pir pul raj rav sant saz sev sherd shul soc sol som sou tach than that the them then they this tho thus tur vav veg vins wap was zir'.split(' '));

export const vowelsOf = (sounds: string) => [...sounds].filter(isVowel).length;

/** An everyday word inside a respelling: "how", "sails", "wood", "berry". */
export function everyday(part: string, lexicon: EnglishLexicon): string | null {
  if (MEANT[part]) return MEANT[part];
  const beats = claps(part, false).length;
  if (part.length < 3 || NOT_MEANT.has(part) || (beats < 2 && KEYED.test(part))) return null;
  // Of one syllable only what the dictionary writes small: "lund" is no more than its letters, whoever Mr. Lund was.
  const one = lexicon.plain(part) ?? (part.length > 3 && /[^s]s$/.test(part) && !/^[^aeiouy]+es$/.test(part) && !NOT_MEANT.has(part.slice(0, -1)) ? lexicon.plain(part.slice(0, -1)) : null);
  const word = beats > 1 ? lexicon.listedSounds(part) : one && lexicon.plain(part) === null ? lexicon.owner(one) : one;
  if (word === null) return null;
  // "oo" is "too" unless the word says otherwise: "wood", "flood", "door".
  if (beats < 2 && part.includes('oo') && word.includes('u')) return null;
  return word.replace('ɹᵊl', 'ɹl');
}

/** A last part without the beat: "KESS-ly" ends like Kelly, not like "lie", "TRUHM-bull" like trouble, "HOW-ston" like Boston. ("puh-LASS-sky" keeps its sky.) */
export const inPassing = (part: string) =>
  part
    .replace(/^(?!(?:cr|dr|fl|fr|pl|sh|sk|sl|sp|tr|wh)y)([^aeiouy]{1,2})y$/, '$1ee')
    .replace(/^([^aeiouy]{0,2})(?:al|ull)$/, '$1uhl')
    .replace(/^([^aeiouy]{0,2}[bdmstx])on$|^([^aeiouy]{0,3}(?<!g))en$/, '$1$2uhn');
