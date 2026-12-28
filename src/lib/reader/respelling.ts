// Sounds into the spelling the app shows for them: hjˈustᵊn → "HYOO-stuhn", by the key in key.ts.

import type { EnglishLexicon } from './english-lexicon';
import { byKey, everyday, inPassing } from './key';
import { PRIMARY, SECONDARY, isVowel, withStress } from './sounds';

const ONSETS = new Set('pl pɹ pj tɹ tw kl kɹ kw kj bl bɹ bj dɹ dw ɡl ɡɹ ɡw fl fɹ fj θɹ ʃɹ sl sm sn sp st sk sw spl spɹ stɹ skɹ skw mj hj vj nj'.split(' '));
const CONSONANT_SPELLING: Record<string, string> = { ʧ: 'ch', ʃ: 'sh', ʒ: 'zh', ʤ: 'j', θ: 'th', ð: 'dh', ŋ: 'ng', ɡ: 'g', j: 'y', ɹ: 'r', ɾ: 't', T: 't', ʔ: 't' };
/** Spellings to try for each vowel, the plainest first; one that reads back wrong is passed over. */
const VOWEL_SPELLING: Record<string, { open: string[]; closed: string[] }> = {
  A: { open: ['ay'], closed: ['ay'] },
  I: { open: ['y', 'ye'], closed: ['y_e', 'y'] },
  O: { open: ['oh'], closed: ['oh', 'oa'] },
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

type Sounded = { onset: string[]; vowel: string; coda: string[]; stress: string };

export function syllables(sounds: string): Sounded[] {
  const out: Sounded[] = [];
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
      const spelled = parts.map((s, i) => {
        const last = i === parts.length - 1;
        const rhotic = s.coda[0] === 'ɹ' && WITH_R[s.vowel];
        const coda = rhotic ? s.coda.slice(1) : s.coda;
        const spell = (list: string[]) => list.map((c) => CONSONANT_SPELLING[c] ?? c).join('');
        // "eye" stands alone, "y" follows a consonant: EYE-luhnd, KY-roh.
        const vowels = s.vowel === 'I' && !s.onset.length ? ['eye'] : rhotic || VOWEL_SPELLING[s.vowel]?.[coda.length ? 'closed' : 'open'] || ['uh'];
        // LYNE-vil, but MYND. A last s that would be heard as z is doubled, MANSS-feeld, or written ce: BRYCE.
        const written = vowels.filter((v) => !v.includes('_') || coda.length === 1).map((v) => (v.includes('_') ? v.replace('_', spell(coda)) : v + spell(coda)));
        const tries = written.flatMap((v) => [spell(s.onset) + v, spell(s.onset) + v.replace(/s$/, 'ss').replace(/se$/, 'ce')]);
        const want = plainly([...s.onset, s.vowel, ...s.coda].join(''));
        const heard = (t: string) => everyday(t, lexicon) ?? byKey(t, last);
        const text = tries.find((t) => plainly(heard(last && i > 0 && s.stress !== PRIMARY ? inPassing(t) : t)) === want) ?? tries[0];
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
