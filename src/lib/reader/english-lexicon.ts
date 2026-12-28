// English words into sounds. The dictionaries and the rules for endings, letters and small
// words come from misaki (hexgrad, Apache-2.0), which is what the voice model learned from,
// so the voice is asked for exactly the sounds it knows.

import { PRIMARY, SECONDARY, isVowel, withStress } from './sounds';
import type { WordFile } from './word-file';

/** How a word is used, when that decides how it is said ("we live" / "a live band"). */
export type Role = 'NOUN' | 'VERB' | 'ADJ' | 'VBD' | null;

/** What comes after a word: a vowel, a consonant, or a pause. */
export type Next = 'vowel' | 'consonant' | 'pause';

const LETTERS = /^[A-Za-z]+$/;
const BEFORE_TAP = new Set('AIOWYiuæɑəɛɪɹʊʌ');

export class EnglishLexicon {
  constructor(private readonly words: WordFile) {}

  /** A line of the word file, if it comes from one of these: g hand-checked, s larger, c CMUdict. */
  private entry(word: string, sources: string): string | null {
    const line = this.words.find(word);
    return line && sources.includes(line[0]) ? line.slice(2) : null;
  }

  /** The entry itself, or the one that differs only by a capital first letter. */
  private listed(word: string, sources: string): string | null {
    const same = this.entry(word, sources);
    if (same !== null || word.length < 2) return same;
    const lower = word.toLowerCase();
    const capital = lower[0].toUpperCase() + lower.slice(1);
    if (word === lower) return this.entry(capital, sources);
    return word === capital ? this.entry(lower, sources) : null;
  }

  /** Whether the dictionaries have an entry for exactly this, such as "drive-in". */
  lists(word: string): boolean {
    return this.listed(word, 'gs') !== null;
  }

  /** Whether the dictionaries have the word itself, or say it as letters. */
  private known(word: string): boolean {
    if (this.listed(word, 'gs') !== null) return true;
    if (!LETTERS.test(word)) return false;
    return word.length === 1 || word.slice(1) === word.slice(1).toUpperCase();
  }

  /** "YMCA", "IDs": the names of its letters, with the stress on the last. */
  letters(word: string): string {
    if (/^[A-Z]+s$/.test(word)) return this.plural(this.letters(word.slice(0, -1)));
    const names = [...word].filter((c) => LETTERS.test(c)).map((c) => this.entry(c.toUpperCase(), 'g') ?? '');
    const light = withStress(names.join(''), 0);
    const last = light.lastIndexOf(SECONDARY);
    return last < 0 ? light : light.slice(0, last) + PRIMARY + light.slice(last + 1);
  }

  private lookup(word: string, role: Role, stress: number | null, next: Next | null): string {
    const entry =
      this.listed(word, 'g') ?? (word === word.toUpperCase() ? this.listed(word.toLowerCase(), 'gs') : this.listed(word, 's'));
    if (entry === null) return this.letters(word);
    const said = byRole(entry);
    return withStress((next === 'pause' && said.get('None')) || (role && said.get(role)) || said.get('DEFAULT') || '', stress);
  }

  /** Small words change with their neighbours: "the" before a vowel, "to" at the end of a line. */
  private smallWord(word: string, next: Next, followedByTo: boolean): string | null {
    if (word === 'I') return `${SECONDARY}I`;
    switch (word.toLowerCase()) {
      case 'a':
        return 'ɐ';
      case 'an':
        return 'ɐn';
      case 'am':
        return next === 'pause' ? 'æm' : 'ɐm';
      case 'to':
        return { pause: 'tu', consonant: 'tə', vowel: 'tʊ' }[next];
      case 'in':
        return next === 'pause' ? `${PRIMARY}ɪn` : 'ɪn';
      case 'the':
        return next === 'vowel' ? 'ði' : 'ðə';
      case 'used':
        return followedByTo ? 'jˈust' : 'jˈuzd';
      default:
        return null;
    }
  }

  /** The sounds of a name with an 's behind it. */
  owner(name: string): string {
    return this.plural(name);
  }

  private plural(stem: string): string {
    const last = stem.at(-1)!;
    if ('ptkfθ'.includes(last)) return `${stem}s`;
    return 'szʃʒʧʤ'.includes(last) ? `${stem}ᵻz` : `${stem}z`;
  }

  private past(stem: string): string {
    const last = stem.at(-1)!;
    if ('pkfθʃsʧ'.includes(last)) return `${stem}t`;
    if (last === 'd') return `${stem}ᵻd`;
    if (last !== 't') return `${stem}d`;
    return stem.length > 1 && BEFORE_TAP.has(stem.at(-2)!) ? `${stem.slice(0, -1)}ɾᵻd` : `${stem}ᵻd`;
  }

  private going(stem: string): string {
    return stem.length > 1 && stem.endsWith('t') && BEFORE_TAP.has(stem.at(-2)!) ? `${stem.slice(0, -1)}ɾɪŋ` : `${stem}ɪŋ`;
  }

  /** "geese's", "paddled", "swimming": a listed stem with its ending. */
  private withEnding(word: string, role: Role, stress: number | null, next: Next): string | null {
    const stem = (...candidates: (string | false)[]) => candidates.find((c): c is string => c !== false && c.length > 0 && this.known(c));
    if (word.length >= 3 && word.endsWith('s')) {
      const s = stem(
        !word.endsWith('ss') && word.slice(0, -1),
        (word.endsWith("'s") || (word.length > 4 && word.endsWith('es') && !word.endsWith('ies'))) && word.slice(0, -2),
        word.length > 4 && word.endsWith('ies') && `${word.slice(0, -3)}y`,
      );
      if (s) return this.plural(this.lookup(s, role, stress, next));
    }
    if (word.length >= 4 && word.endsWith('d')) {
      const s = stem(!word.endsWith('dd') && word.slice(0, -1), word.length > 4 && word.endsWith('ed') && !word.endsWith('eed') && word.slice(0, -2));
      if (s) return this.past(this.lookup(s, role, stress, next));
    }
    if (word.length >= 5 && word.endsWith('ing')) {
      const s = stem(
        word.length > 5 && word.slice(0, -3),
        `${word.slice(0, -3)}e`,
        word.length > 5 && /([bcdgklmnprstvxz])\1ing$|cking$/.test(word) && word.slice(0, -4),
      );
      if (s) return this.going(this.lookup(s, role, stress ?? 0.5, next));
    }
    return null;
  }

  /** The sounds of one word, or null when no dictionary has it. */
  say(written: string, role: Role = null, next: Next = 'pause', followedByTo = false): string | null {
    let word = written.normalize('NFKC').replace(/[‘’]/g, "'");
    const lower = word.toLowerCase();
    const capitals = word === word.toUpperCase() && word !== lower;
    const stress = word === lower ? null : capitals ? 2 : 0.5;

    const small = this.smallWord(word, next, followedByTo);
    if (small) return small;
    const unlisted = this.listed(word, 'gs') === null;
    const lowerKnown = () => this.listed(lower, 'gs') !== null || this.withEnding(lower, role, stress, next) !== null;
    if (word.length > 1 && word !== lower && unlisted && (capitals || word.slice(1) === lower.slice(1)) && lowerKnown()) word = lower;

    if (this.known(word)) return this.lookup(word, role, stress, next);
    if (word.endsWith("s'") && this.known(`${word.slice(0, -2)}'s`)) return this.lookup(`${word.slice(0, -2)}'s`, role, stress, next);
    if (word.endsWith("'") && this.known(word.slice(0, -1))) return this.lookup(word.slice(0, -1), role, stress, next);
    return this.withEnding(word, role, stress, next) ?? this.fromCmudict(lower);
  }

  /** CMUdict has the names the others lack. */
  private fromCmudict(word: string): string | null {
    const whole = this.entry(word, 'c');
    if (whole !== null) return whole;
    const owner = word.endsWith("'s") ? this.entry(word.slice(0, -2), 'c') : null;
    return owner === null ? null : this.plural(owner);
  }

  /** The sounds of a word that some dictionary lists just so, without making it out of a stem and an ending. */
  listedSounds(word: string): string | null {
    return this.listed(word, 'gs') !== null ? this.say(word) : this.entry(word, 'c');
  }

  /** The sounds of a plain listed word, for reading a respelling like "how stun". */
  plain(word: string): string | null {
    const entry = this.entry(word, 'g');
    return entry === null ? null : (byRole(entry).get('DEFAULT') ?? null);
  }
}

/** "DEFAULT=lˈIv|VERB=lˈɪv", or one way to say the word whatever its role. */
function byRole(entry: string): Map<string, string> {
  if (!entry.includes('=')) return new Map([['DEFAULT', entry]]);
  return new Map(entry.split('|').map((part) => part.split('=') as [string, string]));
}

export const startsWithVowel = (sounds: string): Next => {
  const first = [...sounds].find((c) => c !== PRIMARY && c !== SECONDARY);
  return first && isVowel(first) ? 'vowel' : 'consonant';
};
