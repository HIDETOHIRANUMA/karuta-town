// An English card into sounds: words and numbers through the dictionaries, the town's own
// names through its reading book, and a guess (marked as one) for everything else.

import { segmentReadings, type ReadingEntry } from '../reading-book';
import { startsWithVowel, type EnglishLexicon, type Next, type Role } from './english-lexicon';
import { cardinal, numberWords } from './english-numbers';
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
  /** What to say for it: a word, other words in its place ("St." → "Street"), or a pause. */
  kind: 'word' | 'words' | 'letters' | 'taught' | 'pause' | 'line';
  say: string;
};

const SHORT: Record<string, string> = {
  ave: 'avenue', rd: 'road', blvd: 'boulevard', ln: 'lane', hwy: 'highway', mt: 'mount', ft: 'fort', dr: 'doctor', mr: 'mister', mrs: 'missus', ms: 'miss',
  jr: 'junior', sr: 'senior', prof: 'professor', rev: 'reverend', no: 'number', vs: 'versus', etc: 'et cetera', est: 'established', co: 'company',
};
const SIGNS: Record<string, string> = { '&': 'and', '%': 'percent', '+': 'plus', '@': 'at', '=': 'equals', '°': 'degrees' };

const DIGITS = String.raw`\d+(?:,\d{3})*`;
const PIECE = new RegExp(
  [
    String.raw`(?<line>\s+/\s+|\s*\n\s*)`,
    String.raw`(?<gap>\s+)`,
    String.raw`(?<money>[$£€]\s?${DIGITS}(?:\.\d\d?)?)`,
    String.raw`(?<clock>\d{1,2}:\d\d(?!\d))`,
    String.raw`(?<hour>\d{1,2}\s?[ap]\.?m\b\.?)`,
    String.raw`(?<number>${DIGITS}(?:\.\d+)*(?:st|nd|rd|th|['’]?s)?(?![\p{L}\d]))`,
    String.raw`(?<digit>\d)`,
    String.raw`(?<initials>(?:\p{L}\.){2,})`,
    String.raw`(?<short>(?:${['st', ...Object.keys(SHORT)].join('|')})\.)`,
    String.raw`(?<word>['’]?\p{L}[\p{L}\p{M}]*(?:['’]\p{L}+)*(?:(?<=[sS])['’](?!\p{L}))?)`,
    String.raw`(?<hyphen>(?<=[\p{L}\d])-(?=[\p{L}\d]))`,
    String.raw`(?<pause>[,.;:!?…]+|\s*[-–—]+)`,
    String.raw`(?<sign>[&%+@=°])`,
    String.raw`(?<other>.)`,
  ].join('|'),
  'uyi',
);

function money(written: string): string {
  const [name, small] = { $: ['dollar', 'cent'], '£': ['pound', 'pence'], '€': ['euro', 'cent'] }[written[0]]!;
  const [whole, part = ''] = written.slice(1).trim().replaceAll(',', '').split('.');
  const amount = (n: number, unit: string) => `${cardinal(n)} ${unit}${n === 1 || unit === 'pence' ? '' : 's'}`;
  const cents = Number(part.padEnd(2, '0'));
  if (!cents) return amount(Number(whole), name);
  return Number(whole) ? `${amount(Number(whole), name)} and ${amount(cents, small)}` : amount(cents, small);
}

function clock(written: string): string {
  const [hour, minute] = written.split(':').map(Number);
  return `${cardinal(hour)} ${minute === 0 ? "o'clock" : minute < 10 ? `oh ${cardinal(minute)}` : cardinal(minute)}`;
}

/** The words, numbers and pauses of a stretch of text that starts at `offset` on the card. */
function* pieces(text: string, offset: number): Generator<Token> {
  let space = true;
  PIECE.lastIndex = 0;
  for (let m = PIECE.exec(text); m; m = PIECE.exec(text)) {
    const kind = Object.entries(m.groups!).find(([, v]) => v !== undefined)![0];
    const written = m[0];
    const at = { start: offset + m.index, end: offset + m.index + written.length, text: written, space };
    // Only a hyphen, or nothing at all, joins two words into one.
    space = !['hyphen', 'word', 'number', 'digit', 'initials', 'short'].includes(kind);
    if (kind === 'line') yield { ...at, kind: 'line', say: ',' };
    else if (kind === 'pause') yield { ...at, kind: 'pause', say: /[-–—]/.test(written) ? '—' : /\.{2,}|…/.test(written) ? '…' : written[0].replace(':', ',') };
    else if (kind === 'word') yield { ...at, kind: 'word', say: written };
    else if (kind === 'sign') yield { ...at, kind: 'words', say: SIGNS[written], space: true };
    else if (kind === 'number' || kind === 'digit') yield { ...at, kind: 'words', say: numberWords(written) };
    else if (kind === 'money') yield { ...at, kind: 'words', say: money(written) };
    else if (kind === 'clock') yield { ...at, kind: 'words', say: clock(written) };
    else if (kind === 'hour') yield { ...at, kind: 'words', say: `${cardinal(parseInt(written, 10))} ${/a/i.test(written) ? 'A.M.' : 'P.M.'}` };
    else if (kind === 'initials') yield { ...at, kind: 'letters', say: written.replaceAll('.', '') };
    else if (kind === 'short') {
      const key = written.slice(0, -1).toLowerCase();
      // "St. Paul" is a saint, "Paul St." is a street.
      const saint = /^\s+\p{Lu}/u.test(text.slice(m.index + written.length));
      yield { ...at, kind: 'words', say: key === 'st' ? (saint ? 'Saint' : 'Street') : SHORT[key] };
    }
  }
}

const VERB_AFTER = new Set("i you we they who to will would can could should shall may might must do did don't didn't won't can't let's please never".split(' '));
const NOUN_AFTER = new Set('a an the this these those my your his her its our their no some any every each of in on at by for with from'.split(' '));
const OBJECT = new Set('a an the this that these those my your his her our their it me us them all'.split(' '));
const PLACE = new Set('in on at by near with under over beside behind here there where among next'.split(' '));

/** A rough sense of whether a word is a verb or a noun here, from the words beside it. */
function roleOf(word: string, before: Token | undefined, after: Token | undefined): Role {
  const previous = before?.kind === 'word' ? before.say.toLowerCase() : '';
  const following = after?.kind === 'word' ? after.say.toLowerCase() : '';
  if (VERB_AFTER.has(previous)) return 'VERB';
  if (NOUN_AFTER.has(previous)) return 'NOUN';
  // "Close the gate", "the wind winds the flag"; and "the heron lives by the mill".
  if (OBJECT.has(following)) return 'VERB';
  return /^lives?$/i.test(word) && (!following || PLACE.has(following)) ? 'VERB' : null;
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

function sayTokens(written: Token[], tools: EnglishTools, after: Next = 'pause'): Said[] {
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
      if (token.kind === 'taught') sounds = respelled(token.say, token.text, tools.lexicon);
      else if (token.kind === 'letters') sounds = tools.lexicon.letters(token.say);
      else if (token.kind === 'words') sounds = phrase(token.say, next, tools);
      else {
        const following = tokens[i + 1];
        const role = roleOf(token.say, tokens[i - 1], following);
        const plain = token.say.normalize('NFKD').replace(/\p{M}/gu, '');
        const listed = tools.lexicon.say(token.say, role, next, following?.say.toLowerCase() === 'to') ?? tools.lexicon.say(plain, role, next);
        guess = listed === null;
        sounds = listed ?? tools.guesser.guess(plain);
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

/** Words that stand in for something on the card: "nineteen forty-seven", "Saint". */
function phrase(words: string, next: Next, tools: EnglishTools): string {
  return sayTokens([...pieces(words, 0)], tools, next).reduce((all, s) => all + (s.token.space && s.sounds && all ? ' ' : '') + s.sounds, '');
}

export function englishSpeech(text: string, book: ReadingEntry[], tools: EnglishTools): Speech {
  // A verse written all in capitals is not a row of abbreviations.
  const shouted = !/\p{Ll}/u.test(text);
  const tokens: Token[] = [];
  let at = 0;
  for (const run of segmentReadings(text, book, 'en')) {
    if (run.reading === undefined) tokens.push(...pieces(shouted ? run.text.toLowerCase() : run.text, at));
    else {
      const space = at === 0 || /[^\p{L}\p{N}-]/u.test(text[at - 1]);
      tokens.push({ start: at, end: at + run.text.length, text: run.text, space, kind: 'taught', say: run.reading });
    }
    at += run.text.length;
  }

  const speech = new SpeechBuilder();
  for (const { token, sounds, guess } of sayTokens(tokens, tools)) {
    if (token.kind === 'pause') speech.pause(token.say);
    else if (token.kind === 'line') speech.pause(',', true);
    else speech.word(sounds, token, { space: token.space, guess, taught: token.kind === 'taught' });
  }
  return speech.finish();
}
