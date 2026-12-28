// The spelling people use to tell each other how a name is said: "HOW-stuhn", "ver sails".
// It works both ways. The app shows how the voice says a word now, the town types how it
// should sound, and both use the same key:
//
//   ay say   ee see   y/eye my    oh go    oo too   ow now   oy boy    a cat   e/eh bed
//   i/ih sit   ah father   aw law   uh about, sun   uu book   ar, or, er, air, eer
//   ch, sh, zh (vision), th (thin), dh (then), ng, and the stressed part in CAPITALS

import type { EnglishLexicon } from './english-lexicon';
import { PRIMARY, SECONDARY, isVowel, withStress } from './sounds';

const VOWEL_KEY: [string, string][] = [
  ['eigh', 'A'], ['igh', 'I'], ['eye', 'I'],
  ['air', 'ɛɹ'], ['aer', 'ɛɹ'], ['eer', 'ɪɹ'], ['ear', 'ɪɹ'], ['ier', 'ɪɹ'], ['ire', 'Iəɹ'], ['ore', 'ɔɹ'], ['oar', 'ɔɹ'], ['oor', 'ʊɹ'], ['uur', 'ʊɹ'],
  ['ahr', 'ɑɹ'], ['ar', 'ɑɹ'], ['or', 'ɔɹ'], ['er', 'əɹ'], ['ir', 'əɹ'], ['ur', 'əɹ'],
  ['ah', 'ɑ'], ['aa', 'ɑ'], ['aw', 'ɔ'], ['au', 'ɔ'], ['ay', 'A'], ['ai', 'A'], ['ae', 'A'],
  ['eh', 'ɛ'], ['ee', 'i'], ['ea', 'i'], ['ey', 'i'], ['ie', 'i'], ['ih', 'ɪ'],
  ['oh', 'O'], ['oa', 'O'], ['oe', 'O'], ['oo', 'u'], ['ew', 'u'], ['ue', 'u'], ['ow', 'W'], ['ou', 'W'], ['oy', 'Y'], ['oi', 'Y'],
  ['uh', 'ʌ'], ['uu', 'ʊ'],
];
/** A single vowel letter: short before a consonant, long at the end of its part. */
const SHORT: Record<string, string> = { a: 'æ', e: 'ɛ', i: 'ɪ', o: 'ɑ', u: 'ʌ', y: 'I' };
/** (ɐ stands for an a that is "ah" with stress and "uh" without: LAH-ma, VEE-enna.) */
const LONG: Record<string, string> = { a: 'ɐ', e: 'i', i: 'i', o: 'O', u: 'u', y: 'I' };
/** "roze", "vile": the silent e that makes a vowel say its name. */
const NAMED: Record<string, string> = { a: 'A', e: 'i', i: 'I', o: 'O', u: 'u', y: 'I' };

const CONSONANT_KEY: [string, string][] = [
  ['tch', 'ʧ'], ['dge', 'ʤ'],
  ['ch', 'ʧ'], ['sh', 'ʃ'], ['zh', 'ʒ'], ['th', 'θ'], ['dh', 'ð'], ['ph', 'f'], ['wh', 'w'], ['ck', 'k'], ['kh', 'k'], ['gh', 'ɡ'], ['nk', 'ŋk'], ['ng', 'ŋ'], ['qu', 'kw'],
  ['j', 'ʤ'], ['g', 'ɡ'], ['r', 'ɹ'], ['y', 'j'], ['x', 'ks'], ['q', 'k'],
];

/** One part of a respelling by the key alone: "stuhn" → stʌn. */
function byKey(part: string): string {
  let out = '';
  let i = 0;
  const silentE = /^(.*?)([aeiouy])([bcdfgjklmnpqrstvxz]|th|sh|ch)e$/.exec(part);
  const named = silentE && /[^aeiouy]$|^$/.test(silentE[1]) ? silentE[1].length : -1;
  const end = named >= 0 ? part.length - 1 : part.length;
  while (i < end) {
    if (i === named) {
      out += NAMED[part[i]];
      i++;
      continue;
    }
    const vowelAhead = /[aeiou]/.test(part[i + 1] ?? '');
    if (/[aeiou]/.test(part[i]) || (part[i] === 'y' && !vowelAhead)) {
      const key = VOWEL_KEY.find(([spelled]) => part.startsWith(spelled, i) && i + spelled.length <= end);
      if (key) {
        out += key[1];
        i += key[0].length;
      } else {
        out += (i + 1 < end ? SHORT : LONG)[part[i]];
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
const KEYED = /uh|ah|oh|eh|ih|aw|ay|ee|oy|uu|zh|dh|eye|(?<![aeiou])ur$/;

/** One part: an everyday word if it is one ("how", "sails", "wood"), otherwise by the key. */
function soundsOfPart(part: string, lexicon: EnglishLexicon): string {
  const keyed = byKey(part);
  if (part.length < 3 || KEYED.test(part)) return keyed;
  // ("shing" is not "she" with an ending.)
  const word = lexicon.plain(part) ?? (part.length > 3 && (lexicon.lists(part) || !part.endsWith('ing')) ? lexicon.say(part) : null);
  // "oo" is "too" unless the word says otherwise: "wood", "flood", "door".
  return word === null || (part.includes('oo') && word.includes('u')) ? keyed : word;
}

const vowelsOf = (sounds: string) => [...sounds].filter(isVowel).length;

/** Which vowel (counted from 0) carries the main stress, or -1. */
function mainStress(sounds: string): number {
  const at = sounds.indexOf(PRIMARY);
  return at < 0 ? -1 : vowelsOf(sounds.slice(0, at));
}

function oneWord(reading: string, surface: string, lexicon: EnglishLexicon): string {
  const parts = reading.split(/[^A-Za-z']+/).filter(Boolean);
  const capitals = parts.map((p) => p.length > 1 && p === p.toUpperCase());
  const said = parts.map((p) => soundsOfPart(p.toLowerCase().replaceAll("'", ''), lexicon));
  // "kun-NET": the n is written twice and said once.
  said.forEach((s, i) => {
    if (i > 0 && s && !isVowel(s[0]) && said[i - 1].endsWith(s[0])) said[i - 1] = said[i - 1].slice(0, -1);
  });
  const all = said.join('');
  const before = (i: number) => vowelsOf(said.slice(0, i).join(''));
  const within = (i: number) => before(i) + Math.max(0, mainStress(said[i]));

  let main = -1;
  let light = new Set<number>();
  const loud = capitals.filter(Boolean).length;
  if (loud > 0 && loud < parts.length) {
    main = within(capitals.indexOf(true));
  } else {
    // The town changed a sound, not the beat: keep the stress the dictionary gives this word.
    const usual = lexicon.say(surface);
    if (usual && vowelsOf(usual) === vowelsOf(all)) {
      main = mainStress(usual);
      light = lightStresses(usual);
    }
  }
  if (main < 0) {
    // Otherwise the first part that is not a mere "uh".
    const full = said.findIndex((s) => /[AIOWYiuæɑɐɔɛɪʊ]/.test(s));
    main = within(Math.max(0, full));
  }

  let vowel = -1;
  let out = '';
  const sounds = [...all].filter((c) => c !== PRIMARY && c !== SECONDARY);
  sounds.forEach((c, i) => {
    if (!isVowel(c)) {
      // An American t between vowels is tapped: "WAH-ter".
      const tapped = c === 't' && i > 0 && (isVowel(sounds[i - 1]) || sounds[i - 1] === 'ɹ') && isVowel(sounds[i + 1] ?? '') && vowel + 1 !== main;
      out += tapped ? 'ɾ' : c;
      return;
    }
    vowel++;
    const full = { ə: sounds[i + 1] === 'ɹ' ? 'ɜ' : 'ʌ', ɐ: 'ɑ' }[c] ?? c;
    if (vowel === main) out += PRIMARY + full;
    else if (light.has(vowel)) out += SECONDARY + full;
    else out += { ʌ: 'ə', ɜ: 'ə', ɐ: 'ə' }[c] ?? c;
  });
  return out;
}

function lightStresses(sounds: string): Set<number> {
  const out = new Set<number>();
  for (let at = sounds.indexOf(SECONDARY); at >= 0; at = sounds.indexOf(SECONDARY, at + 1)) out.add(vowelsOf(sounds.slice(0, at)));
  return out;
}

/** The sounds of a reading-book entry: how the town says `surface`. */
export function respelled(reading: string, surface: string, lexicon: EnglishLexicon): string {
  const words = surface.trim().split(/\s+/);
  const groups = reading.trim().split(/\s+/);
  // "St. Louis" as "Saint LOO-iss": word for word, each with its own stress.
  if (words.length > 1 && words.length === groups.length) {
    const beat = groups.some((g) => /[A-Z]{2}/.test(g));
    return groups
      .map((g, i) => {
        // "duh MOYN": a small word leans on the stressed one.
        if (beat && /^[a-z]*uh[a-z]*$/.test(g)) return byKey(g).replace('ʌ', 'ə');
        // (A group in capitals is a stressed syllable, not an abbreviation: "TAIR-uh HOHT".)
        return (/-|^[A-Z]{2,}$/.test(g) || KEYED.test(g) ? null : lexicon.say(g)) ?? oneWord(g, words[i], lexicon);
      })
      .join(' ');
  }
  return oneWord(reading, surface, lexicon);
}

// The other way: sounds into a respelling.

const ONSETS = new Set('pl pɹ pj tɹ tw kl kɹ kw kj bl bɹ bj dɹ dw ɡl ɡɹ ɡw fl fɹ fj θɹ ʃɹ sl sm sn sp st sk sw spl spɹ stɹ skɹ skw mj hj vj nj'.split(' '));
const CONSONANT_SPELLING: Record<string, string> = { ʧ: 'ch', ʃ: 'sh', ʒ: 'zh', ʤ: 'j', θ: 'th', ð: 'dh', ŋ: 'ng', ɡ: 'g', j: 'y', ɹ: 'r', ɾ: 't', T: 't', ʔ: 't' };
/** Spellings to try for each vowel, the plainest first; one that reads back wrong is passed over. */
const VOWEL_SPELLING: Record<string, { open: string[]; closed: string[] }> = {
  A: { open: ['ay'], closed: ['ay'] },
  I: { open: ['y'], closed: ['y'] },
  O: { open: ['oh'], closed: ['oh'] },
  W: { open: ['ow', 'ou'], closed: ['ow', 'ou'] },
  Y: { open: ['oy'], closed: ['oy'] },
  i: { open: ['ee'], closed: ['ee'] },
  u: { open: ['oo'], closed: ['oo', 'ew'] },
  æ: { open: ['a'], closed: ['a'] },
  ɑ: { open: ['ah'], closed: ['ah'] },
  ɔ: { open: ['aw'], closed: ['aw'] },
  ɛ: { open: ['eh'], closed: ['e', 'eh'] },
  ɪ: { open: ['ih'], closed: ['i', 'ih'] },
  ᵻ: { open: ['ih'], closed: ['i', 'ih'] },
  ʊ: { open: ['uu'], closed: ['uu'] },
  ə: { open: ['uh'], closed: ['uh'] },
};
const WITH_R: Record<string, string[]> = { ɑ: ['ar', 'ahr'], ɔ: ['or'], ɛ: ['air'], ɪ: ['eer'], i: ['eer'], ʊ: ['oor', 'uur'], ə: ['er', 'ur'], ɜ: ['ur', 'er'] };

type Syllable = { onset: string[]; vowel: string; coda: string[]; stress: string };

function syllables(sounds: string): Syllable[] {
  const out: Syllable[] = [];
  let waiting: string[] = [];
  let stress = '';
  for (const c of sounds) {
    if (c === PRIMARY || c === SECONDARY) stress = c;
    else if (!isVowel(c)) waiting.push(c);
    else {
      const last = out.at(-1);
      let split = 0;
      if (last) {
        // As many consonants as can open a syllable go with the next vowel...
        split = waiting.length;
        for (let k = 0; k < waiting.length; k++) {
          const onset = waiting.slice(k).join('');
          if ((onset.length === 1 && onset !== 'ŋ') || ONSETS.has(onset)) {
            split = k;
            break;
          }
        }
        // ...but a short vowel keeps one: MAP-uhl, not MA-puhl.
        const short = last.vowel === 'æ' || (last.stress && 'ɛɪəʊ'.includes(last.vowel));
        if (split === 0 && waiting.length && short) split = 1;
        if (split === 0 && waiting[0] === 'ɹ' && WITH_R[last.vowel]) split = 1;
      }
      last?.coda.push(...waiting.slice(0, split));
      out.push({ onset: waiting.slice(split), vowel: { ʌ: 'ə', ᵊ: 'ə', ɐ: 'ə' }[c] ?? c, coda: [], stress });
      waiting = [];
      stress = '';
    }
  }
  out.at(-1)?.coda.push(...waiting);
  return out;
}

/** How a word sounds now, spelled out by the key: hjˈustᵊn → "HYOO-stuhn". */
export function respelling(sounds: string, lexicon: EnglishLexicon): string {
  return sounds
    .split(' ')
    .map((word) => {
      const parts = syllables(word);
      if (!parts.length) return [...word].map((c) => CONSONANT_SPELLING[c] ?? c).join('');
      const spelled = parts.map((s) => {
        const rhotic = s.coda[0] === 'ɹ' && WITH_R[s.vowel];
        const coda = rhotic ? s.coda.slice(1) : s.coda;
        const spell = (list: string[]) => list.map((c) => CONSONANT_SPELLING[c] ?? c).join('');
        // "eye" stands alone, "y" follows a consonant: EYE-luhnd, KY-roh.
        const vowels = s.vowel === 'I' && !s.onset.length ? ['eye'] : rhotic || VOWEL_SPELLING[s.vowel]?.[coda.length ? 'closed' : 'open'] || ['uh'];
        // A last s that would be heard as z is doubled: MANSS-feeld.
        const tries = vowels.flatMap((v) => [spell(s.onset) + v + spell(coda), spell(s.onset) + v + spell(coda).replace(/s$/, 'ss')]);
        const want = plainly([...s.onset, s.vowel, ...s.coda].join(''));
        const text = tries.find((t) => plainly(soundsOfPart(t, lexicon)) === want) ?? tries[0];
        return s.stress === PRIMARY && parts.length > 1 ? text.toUpperCase() : text;
      });
      return spelled.join('-');
    })
    .join(' ');
}

/** Sounds without what the key does not write: stress, the tap, and the shades of "uh". */
export function plainly(sounds: string): string {
  return withStress(sounds, -2).replace(/[ʌᵊɐ]/g, 'ə').replace(/ɜ/g, 'ə').replace(/ᵻ/g, 'ɪ').replace(/[ɾTʔ]/g, 't').replace(/iɹ/g, 'ɪɹ');
}
