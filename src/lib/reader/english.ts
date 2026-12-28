// An English card into sounds: words and numbers through the dictionaries, the town's own
// names through its reading book, and a guess (marked as one) for everything else.

import { OWNER, segmentReadings, type ReadingEntry } from '../reading-book';
import { startsWithVowel, type EnglishLexicon, type Next } from './english-lexicon';
import { KNOWN_NAMES, KNOWN_WITH_ACCENTS } from './english-names';
import { cardinal, label, numberWords, ordinal } from './english-numbers';
import { senseOf, type Beside } from './english-senses';
import type { Guesser } from './guess';
import { respelled } from './respelling';
import { PRIMARY, withStress } from './sounds';
import { SpeechBuilder, type Speech } from './speech';

export type EnglishTools = { lexicon: EnglishLexicon; guesser: Guesser };

type Token = {
  start: number;
  end: number;
  text: string;
  /** Written with a space before it; otherwise it leans on the token before ("red-brick"). */
  space: boolean;
  /** What to say for it: a word, other words in its place ("St." → "Street"), a respelling, or a pause. */
  kind: 'word' | 'words' | 'letters' | 'taught' | 'known' | 'pause' | 'line';
  say: string;
  /** A taught or known name with an 's behind it. */
  owns?: boolean;
};

const SHORT: Record<string, string> = {
  ave: 'avenue', rd: 'road', blvd: 'boulevard', ln: 'lane', hwy: 'highway', pkwy: 'parkway', rt: 'route', rte: 'route', sq: 'square', mt: 'mount', mtn: 'mountain', ft: 'fort',
  mr: 'mister', mrs: 'missus', jr: 'junior', sr: 'senior', prof: 'professor', rev: 'reverend', capt: 'captain', sgt: 'sergeant', gov: 'governor',
  no: 'number', vs: 'versus', etc: 'et cetera', est: 'established', co: 'company', st: 'street', dr: 'doctor',
};
/** These are short for something without their full stop too: "Main St", "Dr Lee". */
const NO_STOP = /^(St|Ave|Rd|Blvd|Ln|Hwy|Pkwy|Rte?|Mt|Ft|Dr|Mrs?|Jr|Sr)$/;
/** Short for something with a full stop or before a number: "Nov. 19", "Dec 24", "Sat. morning". At the end of a verse "sun." is the sun. */
const CALENDAR: Record<string, string> = {
  Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', Aug: 'August', Sep: 'September', Sept: 'September', Oct: 'October', Nov: 'November', Dec: 'December',
  Mon: 'Monday', Tue: 'Tuesday', Tues: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Thur: 'Thursday', Thurs: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday',
};
const SHORT_DAY = new RegExp(String.raw`(${Object.keys(CALENDAR).join('|')})(?:\.(?=\s+[\p{Ll}\d&])|(?=\s+\d))`, 'uy');
/** "July 4" is July fourth, but "in May 20 boats" is twenty. */
const AFTER_MONTH = /\b(?:Jan(?:uary|\.)?|Feb(?:ruary|\.)?|Mar(?:ch|\.)?|Apr(?:il|\.)?|May|June|July|Aug(?:ust|\.)?|Sept?(?:ember|\.)?|Oct(?:ober|\.)?|Nov(?:ember|\.)?|Dec(?:ember|\.)?)\s+$/;
/** What goes by its number: a road, a room, a bus, a house. */
const NUMBERED = /\b(?:highway|hwy\.?|route|rte?\.?|interstate|freeway|flight|room|rm\.?|apartment|apt\.?|unit|bus|train|engine|ladder|box|locker|channel|no\.|i-|us[ -])\s*$/i;
const RUNS = /^\s+(?:bus|train|tram|streetcar|trolley|freeway|express|line|runs|rolls|rattles|rumbles|stops|comes|goes|leaves|pulls|turns|is|was|along|past|through|toward|towards)\b/;
const ON_A_STREET = /^\s+(?:\p{Lu}[\p{L}.'’]*\s+){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Lane|Ln|Drive|Dr|Boulevard|Blvd|Way|Court|Place|Square)\b/u;
const SAINTS = /^\s+(Albans|Andrews?|Ann|Anne|Anthony|Augustine|Bernard|Brendan|Catherine|Charles|Clair|Cloud|Croix|Francis|George|Helens?|Ignace|James|Johns?|Johnsbury|Joseph|Lawrence|Louis|Lucie|Marks?|Marys?|Matthew|Michaels?|Nicholas|Nick|Olaf|Patrick|Paul|Peter|Petersburg|Regis|Stephen|Thomas|Vincent)\b/i;
const UNITS: Record<string, string> = { ft: 'feet', lb: 'pounds', lbs: 'pounds', oz: 'ounces', mi: 'miles', mph: 'miles per hour', km: 'kilometers', yd: 'yards', yds: 'yards', hr: 'hours', hrs: 'hours' };
const FRACTIONS: Record<string, string> = { '½': 'half', '1/2': 'half', '¼': 'quarter', '1/4': 'quarter', '¾': 'three quarters', '3/4': 'three quarters', '⅓': 'third', '1/3': 'third', '⅔': 'two thirds', '2/3': 'two thirds' };
const ROMAN: Record<string, number> = { II: 2, III: 3, IV: 4, VI: 6, VII: 7, VIII: 8, IX: 9, XI: 11, XII: 12, XIII: 13 };
const SIGNS: Record<string, string> = { '&': 'and', '%': 'percent', '+': 'plus', '@': 'at', '=': 'equals', '°': 'degrees' };

const DIGITS = String.raw`\d+(?:,\d{3})*`;
const PIECE = new RegExp(
  [
    String.raw`(?<line>\s+/\s+|\s*\n\s*)`,
    String.raw`(?<gap>\s+)`,
    String.raw`(?<money>[$£€]\s?${DIGITS}(?:\.\d\d?)?|\d+\s?¢)`,
    String.raw`(?<fraction>(?:\d+\s?)?[½¼¾⅓⅔]|(?:\d+\s)?(?:[123]/[234])(?![\d/]))`,
    String.raw`(?<clock>\d{1,2}:\d\d(?!\d))`,
    String.raw`(?<hour>\d{1,2}\s?[ap]\.?m\b\.?)`,
    String.raw`(?<number>${DIGITS}(?:\.\d+)*(?:st|nd|rd|th|['’]?s)?(?![\p{L}\d]))`,
    String.raw`(?<digit>\d)`,
    String.raw`(?<initials>(?:\p{L}\.){2,})`,
    String.raw`(?<minus>(?<=^|\s)[-−](?=\d))`,
    String.raw`(?<by>(?<=\d)\s?[x×]\s?(?=\d))`,
    String.raw`(?<unit>(?<=[\d½¼¾⅓⅔]\s?)(?:${Object.keys(UNITS).join('|')})\b\.?)`,
    String.raw`(?<short>(?:${Object.keys(SHORT).join('|')})\.)`,
    String.raw`(?<word>['’]?\p{L}[\p{L}\p{M}]*(?:['’‘ʻ]\p{L}+)*(?:(?<=[sS])['’](?!\p{L}))?)`,
    String.raw`(?<hyphen>(?<=[\p{L}\d])-(?=[\p{L}\d]))`,
    String.raw`(?<pause>[,.;:!?…]+|\s*[-–—]+)`,
    String.raw`(?<heat>°\s?[FC](?!\p{L}))`,
    String.raw`(?<count>#(?=\d))`,
    String.raw`(?<sign>[&%+@=°])`,
    String.raw`(?<other>.)`,
  ].join('|'),
  'uyi',
);

/** "A&W", "R & B", "M&Ms" */
const LETTER_PAIR = /(\p{Lu}{1,2})(\s?&\s?)(\p{Lu}{1,2}s?)(?!\p{L})/uy;
/** Said letter by letter in capitals, though the dictionaries have a word that looks the same: "an ID", "the ER". */
const SPELLED = /^(AA|AD|AWS|CO|EMS|ER|GI|GIS|HMS|ID|LA|LED|PA|RA|TA|UPS|US)s?$/;
/** "Gary, IN" is Gary, Indiana. */
const STATES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  PR: 'Puerto Rico', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};
const AFTER_TOWN = /\p{Lu}[\p{L}\p{M}'’.-]*,\s*$/u;
/** "Part II" is two; a queen or a grandson is the second. */
const COUNTED = /\b(war|part|chapter|act|book|phase|bowl|volume|type|stage|level|class|grade|apollo|rocky)\s+$/i;

function money(written: string): string {
  if (written.endsWith('¢')) return `${cardinal(parseInt(written, 10))} cent${parseInt(written, 10) === 1 ? '' : 's'}`;
  const [name, small] = { $: ['dollar', 'cent'], '£': ['pound', 'pence'], '€': ['euro', 'cent'] }[written[0]]!;
  const [whole, part = ''] = written.slice(1).trim().replaceAll(',', '').split('.');
  const amount = (n: number, unit: string) => `${cardinal(n)} ${unit}${n === 1 || unit === 'pence' ? '' : 's'}`;
  const cents = Number(part.padEnd(2, '0'));
  if (!cents) return amount(Number(whole), name);
  return Number(whole) ? `${amount(Number(whole), name)} and ${amount(cents, small)}` : amount(cents, small);
}

/** "2½" is two and a half, "½ a pie" half a pie, "½ mile" one half mile. */
function fraction(written: string, next: string): string {
  const [, whole, part] = /^(?:(\d+)\s?)??([½¼¾⅓⅔]|\d\/\d)$/.exec(written)!;
  const said = FRACTIONS[part];
  const many = said.endsWith('s');
  if (whole) return `${cardinal(Number(whole))} and ${many ? '' : 'a '}${said}`;
  return many || (said === 'half' && /^\s+an?\b/i.test(next)) ? said : `one ${said}`;
}

/** "St. Paul" is a saint and "Paul St." a street; "Dr. Lee" is a doctor and "Maple Dr." a drive. */
function inFull(short: string, afterName: boolean, next: string): string {
  const name = /^\s+\p{Lu}/u.test(next);
  if (short === 'st' && name && (!afterName || SAINTS.test(next))) return 'saint';
  if (short === 'dr' && afterName && !name) return 'drive';
  return SHORT[short];
}

/** A number and what it stands in: a day of the month, the name of a road, or how many. */
function number(written: string, before: string, next: string): string {
  const n = /^\d{1,3}$/.test(written) ? Number(written) : 0;
  if (n > 0 && n <= 31 && AFTER_MONTH.test(before) && !/^\s+\p{Ll}+s\b/u.test(next)) return ordinal(n);
  if (n > 99 && (NUMBERED.test(before) || ON_A_STREET.test(next) || (/\bthe\s+$/i.test(before) && RUNS.test(next)) || (/\bon the\s+$/i.test(before) && /^\s*($|[/,.;!?])/.test(next)))) return label(n);
  return numberWords(written);
}

function clock(written: string): string {
  const [hour, minute] = written.split(':').map(Number);
  return `${cardinal(hour)} ${minute === 0 ? "o'clock" : minute < 10 ? `oh ${cardinal(minute)}` : cardinal(minute)}`;
}

/** A name with a reading of its own, from the town's book or the list of known names. */
type Named = { end: number; reading: string; kind: 'taught' | 'known' };

/** The words, numbers and pauses of a card. */
function* pieces(card: string, names: Map<number, Named> = new Map()): Generator<Token> {
  // A verse written all in capitals is not a row of abbreviations.
  const shouted = card.length > 3 && !/\p{Ll}/u.test(card);
  const text = shouted ? card.toLowerCase() : card;
  let space = true;
  let afterName = false;
  for (let at = 0; at < text.length; ) {
    const name = names.get(at);
    if (name) {
      const owns = OWNER.test(text.slice(name.end));
      yield { start: at, end: name.end + (owns ? 2 : 0), text: card.slice(at, name.end), space, kind: name.kind, say: name.reading, owns };
      at = name.end + (owns ? 2 : 0);
      space = false;
      afterName = true;
      continue;
    }
    LETTER_PAIR.lastIndex = at;
    const pair = shouted || /\p{L}/u.test(card[at - 1] ?? '') ? null : LETTER_PAIR.exec(card);
    if (pair) {
      for (const [i, part] of pair.slice(1).entries()) {
        yield { start: at, end: at + part.length, text: part, space: i > 0 || space, kind: i === 1 ? 'words' : 'letters', say: i === 1 ? 'and' : part };
        at += part.length;
      }
      space = false;
      continue;
    }
    SHORT_DAY.lastIndex = at;
    const day = shouted || /\p{L}/u.test(card[at - 1] ?? '') ? null : SHORT_DAY.exec(card);
    if (day) {
      const end = at + day[0].length;
      yield { start: at, end, text: day[0], space, kind: 'words', say: CALENDAR[day[1]] };
      at = end;
      space = false;
      afterName = true;
      continue;
    }
    PIECE.lastIndex = at;
    const m = PIECE.exec(text)!;
    const kind = Object.entries(m.groups!).find(([, v]) => v !== undefined)![0];
    const written = m[0];
    const next = card.slice(at + written.length);
    const here = { start: at, end: at + written.length, text: written, space };
    at = here.end;
    // Only a hyphen, or nothing at all, joins two words into one.
    space = !['hyphen', 'word', 'number', 'digit', 'initials', 'short'].includes(kind);
    const words = (say: string): Token => ({ ...here, kind: 'words', say });
    const short = kind === 'short' ? written.slice(0, -1) : kind === 'word' && NO_STOP.test(shouted ? written[0].toUpperCase() + written.slice(1) : written) ? written : null;

    if (kind === 'line') yield { ...here, kind: 'line', say: ',' };
    else if (kind === 'pause') yield { ...here, kind: 'pause', say: /[-–—]/.test(written) ? '—' : /\.{2,}|…/.test(written) ? '…' : written[0].replace(':', ',') };
    else if (short) yield words(inFull(short.toLowerCase(), afterName, next));
    else if (kind === 'word' && /^['’]n$/i.test(written)) yield words('an');
    else if (kind === 'word' && written in STATES && AFTER_TOWN.test(card.slice(0, here.start))) yield words(STATES[written]);
    // "US mail", "POW memorial" (but "POW!"), "Vitamin A" (but "Once Upon A Time")
    else if (kind === 'word' && (SPELLED.test(written) || (written === 'POW' && !next.startsWith('!')) || (written === 'A' && afterName && /^\s*($|[,.;:!?/])/.test(next)))) yield { ...here, kind: 'letters', say: written };
    else if (kind === 'word' && /^WW(II?|[12])$/.test(written)) yield words(`World War ${/II|2/.test(written) ? 'Two' : 'One'}`);
    else if (kind === 'word' && written === 'I' && /\bworld war\s+$/i.test(text.slice(0, here.start))) yield words('one');
    else if (kind === 'word' && afterName && written.length > 1 && written in ROMAN) yield words(COUNTED.test(text.slice(0, here.start)) ? cardinal(ROMAN[written]) : `the ${ordinal(ROMAN[written])}`);
    else if (kind === 'word') yield { ...here, kind: 'word', say: written };
    else if (kind === 'sign') yield { ...words(SIGNS[written]), space: true };
    else if (kind === 'count') yield { ...words('number'), space: true };
    else if (kind === 'minus') yield { ...words('minus'), space: true };
    else if (kind === 'by') yield { ...words('by'), space: true };
    else if (kind === 'heat') yield { ...words(/c/i.test(written) ? 'degrees Celsius' : 'degrees'), space: true };
    else if (kind === 'number' || kind === 'digit') yield words(number(written, card.slice(0, here.start), next));
    else if (kind === 'fraction') yield words(fraction(written, next));
    else if (kind === 'unit') yield { ...words(oneOf(UNITS[written.replace('.', '').toLowerCase()], text.slice(0, here.start))), space: true };
    else if (kind === 'money') yield words(money(written));
    else if (kind === 'clock') yield words(clock(written));
    else if (kind === 'hour') yield words(`${cardinal(parseInt(written, 10))} ${/a/i.test(written) ? 'A.M.' : 'P.M.'}`);
    else if (kind === 'initials') yield { ...here, kind: 'letters', say: written.replaceAll('.', '') };
    if (kind !== 'gap') afterName = (kind === 'word' && /^\p{Lu}/u.test(card.slice(here.start))) || kind === 'number';
  }
}

/** "5 lbs." and "1 lb.": pounds, pound. */
const oneOf = (units: string, before: string) => (/(^|[^\d.,])1\s?$/.test(before) ? units.replace(/^feet/, 'foot').replace(/^(\w+)s\b/, '$1') : units);

/** The words around a token. A subject may stand at the end of the line above, but not past a comma. */
function besides(tokens: Token[], i: number, card: string): Beside {
  const word = (t: Token | undefined) => (!t || t.kind === 'pause' || t.kind === 'line' ? '' : t.text.toLowerCase().replaceAll('’', "'"));
  const above = tokens[i - 1]?.kind === 'line' ? i - 2 : i - 1;
  const before = word(tokens[above]);
  const after = word(tokens[i + 1]);
  return { before, before2: before && word(tokens[above - 1]), after, after2: after && word(tokens[i + 2]), opens: above !== i - 1 || !before, card };
}

const WEIGHTY = new Set('AIOQWYʤʧ');
const weight = (sounds: string) => [...sounds].reduce((n, c) => n + (WEIGHTY.has(c) ? 2 : 1), 0);

/** "red-brick" is said as one word, so only its strongest parts keep their full stress. */
function easeCompound(parts: { sounds: string; text: string }[]): void {
  const said = parts.filter((p) => p.sounds);
  if (said.length === 2 && said[0].text.length === 1) {
    said[1].sounds = withStress(said[1].sounds, -0.5);
    return;
  }
  const stressed = said.filter((p) => p.sounds.includes(PRIMARY)).length;
  if (said.length < 2 || stressed <= Math.floor((said.length + 1) / 2)) return;
  const byStrength = [...said].sort((a, b) => Number(a.sounds.includes(PRIMARY)) - Number(b.sounds.includes(PRIMARY)) || weight(a.sounds) - weight(b.sounds));
  for (const p of byStrength.slice(0, Math.floor(said.length / 2))) p.sounds = withStress(p.sounds, -0.5);
}

type Said = { token: Token; sounds: string; guess: boolean; text: string };

/** "drive-in" and "merry-go-round" are words of their own when the dictionary lists them so. */
function joinListed(tokens: Token[], lexicon: EnglishLexicon): Token[] {
  const out: Token[] = [];
  for (let i = 0; i < tokens.length; ) {
    let end = i + 1;
    while (end < tokens.length && !tokens[end].space && tokens[end].kind === 'word' && tokens[i].kind === 'word') end++;
    const whole = tokens.slice(i, end).map((t) => t.say).join('-');
    if (end - i > 1 && lexicon.lists(whole)) out.push({ ...tokens[i], end: tokens[end - 1].end, text: whole, say: whole });
    else out.push(...tokens.slice(i, end));
    i = end;
  }
  return out;
}

/** "MoonPies", "PopTies": two words with a capital each, when the dictionaries have both. */
function twoWords(word: string, lexicon: EnglishLexicon): string | null {
  const halves = /^(\p{Lu}\p{Ll}{2,})(\p{Lu}\p{Ll}{2,})$/u.exec(word);
  const [first, second] = halves ? [lexicon.say(halves[1], null, 'consonant'), lexicon.say(halves[2])] : [null, null];
  return first && second ? first + withStress(second, -0.5) : null;
}

/** Endings of town names, as they are said behind another word: Zanes|ville, Smith|ville. */
const TOWN_ENDINGS: Record<string, string> = { ville: 'vˌɪl', burg: 'bˌɜɹɡ', field: 'fˌild', wood: 'wˌʊd', port: 'pˌɔɹt', town: 'tˌWn', dale: 'dˌAl', view: 'vjˌu', side: 'sˌId', brook: 'bɹˌʊk', ford: 'fəɹd', land: 'lənd' };
const TOWN = new RegExp(`^(\\p{Lu}\\p{Ll}{3,})(${Object.keys(TOWN_ENDINGS).join('|')})$`, 'u');

/** A name no dictionary has. Its 's is no part of the riddle: "Zumbrota's" is Zumbrota with a z. */
function unheard(word: string, tools: EnglishTools): string {
  const owner = /^(.+)['’]s$/i.exec(word);
  if (owner) return tools.lexicon.owner(unheard(owner[1], tools));
  const [, stem = '', ending = ''] = TOWN.exec(word) ?? [];
  return stem ? (tools.lexicon.say(stem, null, 'consonant') ?? tools.guesser.guess(stem)) + TOWN_ENDINGS[ending] : tools.guesser.guess(word);
}

function sayTokens(written: Token[], card: string, tools: EnglishTools, after: Next = 'pause'): Said[] {
  const tokens = joinListed(written, tools.lexicon);
  const said: Said[] = [];
  let next = after;
  // From the end, because how a small word is said depends on what follows it.
  for (let i = tokens.length - 1; i >= 0; i--) {
    const token = tokens[i];
    let sounds = '';
    let guess = false;
    if (token.kind === 'pause' || token.kind === 'line') {
      next = 'pause';
    } else {
      if (token.kind === 'taught' || token.kind === 'known') {
        sounds = respelled(token.say, token.text, tools.lexicon);
        if (token.owns) sounds = tools.lexicon.owner(sounds);
      } else if (token.kind === 'letters') sounds = tools.lexicon.letters(token.say);
      else if (token.kind === 'words') sounds = phrase(token.say, next, tools);
      else {
        const beside = besides(tokens, i, card);
        const sense = senseOf(token.say, beside);
        const word = 'like' in sense ? sense.like : token.say;
        const role = 'like' in sense ? null : sense.role;
        // "café", "Hawai‘i"
        const plain = word.normalize('NFKD').replace(/\p{M}|['’‘ʻ](?=[aeiou])/gu, '');
        const listed = tools.lexicon.say(word, role, next, beside.after === 'to') ?? tools.lexicon.say(plain, role, next);
        const two = listed === null ? twoWords(plain, tools.lexicon) : null;
        guess = listed === null && two === null;
        sounds = listed ?? two ?? unheard(plain, tools);
      }
      if (sounds) next = startsWithVowel(sounds);
    }
    said.unshift({ token, sounds: sounds.replaceAll('ɾ', 'T').replaceAll('ʔ', 't'), guess, text: token.text });
  }
  for (let i = 0; i < said.length; ) {
    let end = i + 1;
    while (end < said.length && !said[end].token.space && said[end].sounds) end++;
    if (end - i > 1) easeCompound(said.slice(i, end));
    i = end;
  }
  return said;
}

/** Words that stand in for something on the card: "nineteen forty-seven", "saint". */
function phrase(words: string, next: Next, tools: EnglishTools): string {
  return sayTokens([...pieces(words)], words, tools, next).reduce((all, s) => all + (s.token.space && s.sounds && all ? ' ' : '') + s.sounds, '');
}

/** Accents off, letter for letter, so that places in the text stay where they are. */
const unaccented = (text: string) => text.replace(/[^\x00-\x7f]/g, (c) => (/['’‘ʻ]/.test(c) ? "'" : /^[a-z]\p{M}+$/iu.test(c.normalize('NFKD')) ? c.normalize('NFKD')[0] : c));

/** The town's book first, then the names everybody agrees on. */
function namesIn(text: string, book: ReadingEntry[]): Map<number, Named> {
  const names = new Map<number, Named>();
  const lists: { entries: ReadingEntry[]; kind: Named['kind']; seen: string }[] = [
    { entries: book, kind: 'taught', seen: text },
    { entries: KNOWN_WITH_ACCENTS, kind: 'known', seen: text },
    { entries: KNOWN_NAMES, kind: 'known', seen: unaccented(text) },
  ];
  const look = (from: number, to: number, [list, ...rest]: typeof lists) => {
    if (!list) return;
    let at = from;
    for (const run of segmentReadings(list.seen.slice(from, to), list.entries, 'en')) {
      const end = at + run.text.length;
      if (run.reading === undefined) look(at, end, rest);
      else names.set(at, { end, reading: run.reading, kind: list.kind });
      at = end;
    }
  };
  look(0, text.length, lists);
  return names;
}

/** The 's of "Houston's" in letters and in sounds, so that the town is asked about "Houston". */
function ownerOf(token: Token, sounds: string): { letters: number; sounds: number } | undefined {
  const owns = token.owns || (token.kind === 'word' && /['’]s$/i.test(token.text) && !/^(it|that|what|who|he|she|there|here|where|how|when|let|one)['’]s$/i.test(token.text));
  return owns ? { letters: 2, sounds: /[szʃʒʧʤ]ᵻz$/.test(sounds) ? 2 : 1 } : undefined;
}

export function englishSpeech(text: string, book: ReadingEntry[], tools: EnglishTools): Speech {
  const speech = new SpeechBuilder();
  for (const { token, sounds, guess } of sayTokens([...pieces(text, namesIn(text, book))], text, tools)) {
    if (token.kind === 'pause') speech.pause(token.say);
    else if (token.kind === 'line') speech.pause(',', true);
    else speech.word(sounds, token, { space: token.space, guess, taught: token.kind === 'taught', owner: ownerOf(token, sounds) });
  }
  return speech.finish();
}
