// What a town types for a name, into sounds: "HOW-stuhn", "how ston" and "Howstun" are all hˈWstən.
// The key is in key.ts, the cutting of one-piece spellings in claps.ts, the beat in beat.ts.

import { beatOf, endingOf, weigh, type Syllable } from './beat';
import { claps, inTheKey } from './claps';
import type { EnglishLexicon } from './english-lexicon';
import { KEYED, byKey, everyday, inPassing, vowelsOf } from './key';
import { plainly, syllables } from './respelling';
import { PRIMARY, SECONDARY, isVowel } from './sounds';

/** A syllable of what was typed. */
type Typed = Syllable & {
  /** Its letters; none for a syllable inside a longer everyday word. */
  text: string;
  /** Whether it is an everyday word: "how", "man". */
  word?: boolean;
  /** The number of the part it stands in, and whether that is in capitals. */
  part: number;
  capital: boolean;
  /** Its place among the claps, if the part was typed in one piece and it has a single vowel letter. */
  piece?: { cut: string[]; at: number };
  /** The vowel the dictionary has here, if it counts as many syllables. */
  usual?: string;
};

const firstVowel = (sounds: string) => [...sounds].find(isVowel) ?? '';
const isSlight = (vowel: string) => vowel !== '' && 'əᵊᵻɪ'.includes(vowel);

/** How many syllables a word of the card has: by the dictionary, else by its letters. */
function beatsIn(word: string, lexicon: EnglishLexicon): number {
  const letters = word.toLowerCase().replace(/[^a-z]/g, '');
  return vowelsOf(lexicon.say(word) ?? '') || (letters ? claps(letters).length : 1);
}

/** The parts of a typed spelling, cut at its spaces and hyphens, and where capitals begin and end: "wahDEEnuh". */
function partsOf(reading: string, surface: string, lexicon: EnglishLexicon): string[] {
  const parts = reading.split(/[^A-Za-z']+|(?<=[a-z])(?=[A-Z]{2})|(?<=[A-Z]{2})(?=[a-z]*[aeiouy]|[a-z]+[lmn]\b)/).map((p) => p.replaceAll("'", '')).filter(Boolean);
  if (parts.length > 1) return parts;
  // "lineville", "kimbleton": the e belongs to the first half.
  const [, town, ending] = /^(.*[aeiouy][^aeiouy]+e)(ville?|f(?:ie|ee)ld|wood|port|town|dale|view|side|brook|ford|land|burg|(?<=le)t(?:o|u|uh)n)$/i.exec(parts[0] ?? '') ?? [];
  if (town) return [town, ending];
  // "colefax" has two syllables, as Colfax has: cole-fax.
  const [, front, back] = /^(.*[aeiouy][^aeiouy]+e)([^aeiouy].*)$/i.exec(parts[0] ?? '') ?? [];
  const beats = beatsIn(surface, lexicon);
  const clapped = (part: string) => claps(part.toLowerCase()).length;
  return front && clapped(parts[0]) > beats && clapped(front) + clapped(back) === beats ? [front, back] : parts;
}

/** Each of these is two words: a row of seats, a row in the street. */
const TWO_WORDS = /^(?:bow|row|sow)$/;

/**
 * Where a spelling can be read in two ways, the town means the one the dictionary has there:
 * "oo" as in book for Worcester, "th" as in then for Wethersfield, "do" for Dumont, "ol" as in old for Holstein,
 * "row" as in a boat for Roanoke.
 */
function settled(sounds: string, text: string, usual: string, name: string, lexicon: EnglishLexicon): string {
  if (TWO_WORDS.test(text)) return sounds.replace(/[OW]/, usual === 'O' ? 'O' : 'W');
  if (text === 'a' && (usual === 'æ' || usual === 'A')) return usual;
  if (name.includes('ð') !== name.includes('θ')) sounds = sounds.replace(/[θð]/, name.includes('ð') ? 'ð' : 'θ');
  if (usual === 'u' && (/oo/.test(text) || /^(?:do|to)$/.test(text))) return sounds.replace(/[ʊO]/, 'u');
  if (usual === 'O' && /^[^aeiou]*ol$/.test(text)) return sounds.replace('ɑ', 'O');
  const book = usual === 'ʊ' ? /oo|u[^h]/.test(text) : text.includes('oo') && everyday(text.replace(/s$/, ''), lexicon)?.includes('ʊ');
  return book ? sounds.replace(/[uʌ]/, 'ʊ') : sounds;
}

function typed(reading: string, surface: string, lexicon: EnglishLexicon): Typed[] {
  const name = lexicon.say(surface) ?? '';
  const vowels = [...name].filter(isVowel);
  const parts = partsOf(reading, surface, lexicon);
  const out: Typed[] = [];
  parts.forEach((written, part) => {
    // ("kee-O-tuh", but not "A dair".)
    const capital = /[A-Z]{2}/.test(written) || (part > 0 && /^[A-Z]$/.test(written));
    const last = part === parts.length - 1;
    let text = written.toLowerCase();
    if (part > 0 && !capital) {
      if (last) text = inPassing(text);
      // "HOW-stn", and the i of "MISH-i-gan", which is no "eye" there
      text = text.replace(/^([^aeiouy]+)([lmn])$/, '$1uh$2').replace(/^i$/, last ? 'ee' : 'ih');
    }
    // "LOU-iss-vill", "LOU-uh-vuhl"
    const word = text === 'lou' && /^[aeiou]/i.test(parts[part + 1] ?? '') ? 'lˈu' : everyday(text, lexicon);
    if (word !== null) {
      const inside = syllables(word);
      for (const s of inside) {
        const sounds = [...s.onset, s.vowel, ...s.coda].join('');
        // "are", "or" and "sir" have no full stress of their own in the dictionary.
        const weight = s.stress === PRIMARY ? 3 : inside.length > 1 ? 0 : weigh(text, sounds, undefined);
        out.push({ text: inside.length > 1 ? '' : text, word: true, sounds, weight, part, capital });
      }
      return;
    }
    const cut = claps(text, parts.length === 1);
    // "onzlow", "barlow", but "mosscow" as the dictionary has it
    if (parts.length === 1 && cut.length > 1 && vowels.at(-1) !== 'W') cut.push(cut.pop()!.replace(/(?<=[^aeiouy])ow$/, 'oh'));
    cut.forEach((clap, at) => {
      const single = cut.length > 1 && /^(?:qu|[^aeiouy]|y(?=[aeiou]))*[aeiouy][^aeiouy]*$/.test(clap);
      out.push({ text: clap, sounds: byKey(clap, last && at === cut.length - 1), weight: 2, part, capital, ...(single && { piece: { cut, at } }) });
    });
  });

  out.forEach((s, i) => {
    if (vowels.length === out.length) s.usual = vowels[i];
    if (s.text) s.sounds = settled(s.sounds, s.text, s.usual ?? '', name, lexicon);
  });
  out.forEach((s, i) => {
    const { piece, text } = s;
    const next = out[i + 1]?.sounds ?? '';
    if (piece && (/^[^aeiouy]*[aeiu]$/.test(text) || (piece.at > 0 && /^[^aeiouy]y$/.test(text) && piece.cut[piece.at - 1].endsWith(text[0])))) {
      // One open vowel letter is weak beside a long vowel: "lamoyl", "napeer", "kanoke".
      s.weight = piece.cut.length === 2 && /(?:[AIOWYiu]|[ɪʊ]ɹ)[^AIOWYiu]*$/.test(next) && !/[AIOWYiu]$/.test(next) ? 0 : 1;
    } else if (text && s.weight !== 3) {
      s.weight = weigh(text, s.sounds, out[i + 1]?.sounds);
    }
  });
  return out;
}

function lightStresses(sounds: string): number[] {
  const out: number[] = [];
  for (let at = sounds.indexOf(SECONDARY); at >= 0; at = sounds.indexOf(SECONDARY, at + 1)) out.push(vowelsOf(sounds.slice(0, at)));
  return out;
}

/** Which vowel has the full stress, counted from 0. */
const beatAt = (sounds: string) => vowelsOf(sounds.slice(0, Math.max(0, sounds.indexOf(PRIMARY))));

/** How the dictionary stresses this name, as long as the town left the beat alone. */
function usualBeat(all: Typed[], surface: string, lexicon: EnglishLexicon): { main: number; light: Set<number> } | null {
  const name = lexicon.say(surface);
  if (!name?.includes(PRIMARY) || vowelsOf(name) !== all.length) return null;
  const main = beatAt(name);
  const loud = all[main];
  const slight = (i: number) => 'ʌəɐ'.includes(firstVowel(all[i].sounds));
  // Whoever types "uh" where the dictionary is loud means another beat: "cal us" for Calais.
  // ("dur" for Durant's "duur" is no weaker.)
  const weaker = slight(main) && !(loud.sounds.includes('əɹ') ? 'ɜəʊ' : 'ʌəɐ').includes(loud.usual!);
  // So does whoever ends in "ee" where the dictionary has a loud "ay": "muh sir vee" for Meservey.
  const ends = main === all.length - 1 && loud.sounds.endsWith('i') && loud.usual !== 'i';
  // Or types a long vowel, or a word with its own beat, where the dictionary has an "uh": "trih po luh" for Tripoli, "mad rid", "ar kansas".
  const near = all.at(-2);
  const beaten = near?.weight === 3 && (!near.text || all.length === 2);
  const longer = near && near !== loud && 'əᵊ'.includes(near.usual!) && (beaten || (near.weight === 2 && 'AIOWY'.includes(firstVowel(near.sounds))));
  return weaker || ends || longer ? null : { main, light: new Set(lightStresses(name).filter((i) => !slight(i))) };
}

/** `tail` is how many of the last syllables hold the beat, when the card has two words there: "demoyn" for Des Moines. */
function oneWord(reading: string, surface: string, lexicon: EnglishLexicon, tail = Infinity): string {
  const all = typed(reading, surface, lexicon);
  if (!all.length) return '';
  const name = lexicon.say(surface) ?? '';
  /** The loud syllable of a part in capitals. */
  const loudest = (part: number) => {
    const from = all.findIndex((s) => s.part === part);
    const inside = all.filter((s) => s.part === part);
    const own = inside.findIndex((s) => s.weight === 3);
    return from + (own < 0 ? beatOf(inside, '') : own);
  };
  const capitals = [...new Set(all.filter((s) => s.capital).map((s) => s.part))];
  let main: number;
  let light: Set<number>;
  if (capitals.length && all.some((s) => !s.capital)) {
    // Of two loud parts the one the dictionary stresses has the beat, "AN-DOH-ver", or else the later one, "PAW-HUHS-kuh", but no ending: "HAN-luhn-TOWN".
    const loud = capitals.map(loudest);
    const usual = vowelsOf(name) === all.length ? beatAt(name) : -1;
    main = loud.includes(usual) ? usual : (loud.findLast((i) => i < all.length - endingOf(all, surface)) ?? loud[0]);
    light = new Set(loud.filter((i) => i !== main));
  } else {
    const usual = usualBeat(all, surface, lexicon);
    const before = Math.max(0, all.length - tail);
    main = usual?.main ?? before + beatOf(all.slice(before), surface);
    // Two before the beat a full syllable has a light stress, and so has an everyday word with a long vowel: "fair view", but not "ken sit".
    light = usual?.light ?? new Set(all.flatMap((s, i) => (i !== main && ((s.weight === 3 && /[AIOWYiuɔɑæ]/.test(s.sounds)) || (main - i === 2 && s.weight === 2)) ? [i] : [])));
  }

  const said = all.map((s, i) => {
    let { sounds } = s;
    if (s.piece) {
      const { cut, at } = s.piece;
      sounds = settled(byKey(inTheKey(cut, main - i + at)[at], i === all.length - 1), s.text, s.usual ?? '', name, lexicon);
      // "tolido": one vowel letter in a one-piece name is any of its sounds, so the dictionary's.
      const could = { a: 'æɑA', e: 'iɛ', i: 'iɪI', o: 'Oɑ', u: 'uʌ' }[/^[^aeiouy]*([aeiou])$/.exec(s.text)?.[1] ?? ''];
      if (i === main && s.usual && could?.includes(s.usual)) sounds = sounds.replace(firstVowel(sounds), s.usual);
    }
    // Beside the beat, letters taken over from the name are as slight as the dictionary has them: "ne-VAY-da", "MASS-ih-lon".
    // (Only letters that the key writes in another way: "AN" is always what the page shows as "an".)
    const same = /^[^aeiouy]*(?:[aeiou]|o[^aeiouy]{1,2})$/.test(s.text) && surface.toLowerCase().includes(s.text);
    if (same && !s.word && i !== main && !light.has(i) && isSlight(s.usual ?? '')) sounds = sounds.replace(firstVowel(sounds), s.usual!);
    return accented(sounds, i === main ? PRIMARY : light.has(i) ? SECONDARY : '');
  });
  said.forEach((s, i) => {
    if (i === 0 || isVowel(s[0]) || s[0] === PRIMARY || s[0] === SECONDARY) return;
    // "HOWS-ton" has the s of Houston, not the z of "hows".
    if ('ptkfθsʃʧ'.includes(s[0]) && all[i - 1].text.endsWith('s')) said[i - 1] = said[i - 1].replace(/z$/, 's');
    // "kun-NET": the n is written twice and said once.
    if (said[i - 1].endsWith(s[0])) said[i - 1] = said[i - 1].slice(0, -1);
  });
  // The voice says ROH-lee already. Whoever types "ROW-lee" now means the other row.
  const row = all.findIndex((s) => TWO_WORDS.test(s.text));
  if (row >= 0 && main === beatAt(name) && plainly(said.join('')) === plainly(name)) said[row] = said[row].replace('O', 'W');
  // An American t between vowels is tapped: "WAH-ter".
  return said.join('').replace(/[^]t(?=[^])/gu, (pair, at: number, whole: string) => ((isVowel(pair[0]) || pair[0] === 'ɹ') && isVowel(whole[at + 2]) ? `${pair[0]}ɾ` : pair));
}

/** A syllable with its stress. "uh" is full on the beat (sun, bird) and slight beside it. */
function accented(sounds: string, stress: string): string {
  const at = [...sounds].findIndex(isVowel);
  if (at < 0) return sounds;
  const vowel = sounds[at];
  const said = stress ? ({ ə: sounds[at + 1] === 'ɹ' ? 'ɜ' : 'ʌ', ɐ: 'ɑ' }[vowel] ?? vowel) : ({ ʌ: 'ə', ɜ: 'ə', ɐ: 'ə' }[vowel] ?? vowel);
  return sounds.slice(0, at) + stress + said + sounds.slice(at + 1);
}

/** The sound a word begins with, as far as its first letter tells. */
const beginning = (word: string) => word.toLowerCase().replace(/^c(?=[eiy])/, 's').replace(/^(?:c|qu)/, 'k').replace(/^ph/, 'f').replace(/^[aeiou]/, 'a')[0];

/** Which of the typed groups belong to which word of the card: "san ruh fell" is San + Rafael. */
function shared(groups: string[], words: string[], lexicon: EnglishLexicon): string[] {
  const typedBeats = groups.map((g) => typed(g, g, lexicon).length);
  const wordBeats = words.map((w) => beatsIn(w, lexicon));
  const known = new Map<string, { fit: number; cut: string[] }>();
  /** The best way to give the groups from `g` on to the words from `w` on. */
  const best = (g: number, w: number): { fit: number; cut: string[] } => {
    const found = known.get(`${g} ${w}`);
    if (found) return found;
    const left = words.length - 1 - w;
    let top = { fit: -Infinity, cut: [] as string[] };
    for (let end = left ? g + 1 : groups.length; end <= groups.length - left; end++) {
      const run = groups.slice(g, end).join(' ');
      const beats = typedBeats.slice(g, end).reduce((sum, n) => sum + n, 0);
      const rest = left ? best(end, w + 1) : { fit: 0, cut: [] };
      const fit = rest.fit + (run.toLowerCase() === words[w].toLowerCase() ? 2 : 0) + (beginning(run) === beginning(words[w]) ? 1 : 0) - Math.abs(beats - wordBeats[w]) / 2;
      if (fit > top.fit) top = { fit, cut: [run, ...rest.cut] };
    }
    known.set(`${g} ${w}`, top);
    return top;
  };
  return best(0, 0).cut;
}

/** The sounds of a reading-book entry: how the town says `surface`. */
export function respelled(reading: string, surface: string, lexicon: EnglishLexicon): string {
  const words = surface.trim().split(/\s+/);
  const groups = reading.trim().split(/\s+/);
  if (words.length === 1) return oneWord(reading, surface, lexicon);
  if (groups.length < words.length) return oneWord(reading, words.at(-1)!, lexicon, beatsIn(words.at(-1)!, lexicon));
  // "St. Louis" as "Saint LOO-iss": word for word, each with its own stress.
  const beat = groups.some((g) => /[A-Z]{2}/.test(g));
  return shared(groups, words, lexicon)
    .map((g, i) => {
      // "duh MOYN", "canyon duh shay": a small word leans on the next.
      if ((beat ? /^[a-z]*uh[a-z]*$/ : /^[a-z]?uh$/).test(g)) return byKey(g).replace('ʌ', 'ə');
      // (A group in capitals is a stressed syllable, not an abbreviation: "TAIR-uh HOHT".)
      return (/[- ]|^[A-Z]{2,}$/.test(g) || KEYED.test(g) || TWO_WORDS.test(g) ? null : lexicon.say(g)) ?? oneWord(g, words[i], lexicon);
    })
    .join(' ');
}
