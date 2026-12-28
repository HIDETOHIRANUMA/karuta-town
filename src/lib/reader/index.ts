// The town's reader: a card and its reading book in, a voice out.

import path from 'node:path';
import type { Lang, ReadingEntry } from '../reading-book';
import { EnglishLexicon } from './english-lexicon';
import { englishSpeech, type EnglishTools } from './english';
import { Guesser } from './guess';
import { japaneseSpeech, type JapaneseTools } from './japanese';
import { Narrator } from './kitten';
import { encodeMp3 } from './mp3';
import { respelling } from './respelling';
import type { Speech } from './speech';
import { Splitter } from './splitter';
import { finishWave, SAMPLE_RATE } from './wave';
import { WordFile } from './word-file';

export type Pace = 'normal' | 'slow';
export type CardToRead = { text: string; yomi?: string; readings: ReadingEntry[]; lang: Lang };
export type { Speech, SpokenWord } from './speech';

/** Filled by scripts/fetch-voice.mjs before the build and the dev server. */
const FOLDER = path.join(process.cwd(), 'voice-model');

/** The pace of a karuta reader, who reads to be found, not to be done: six to seven syllables a second in Japanese. */
const SPEED: Record<Lang, Record<Pace, number>> = { en: { normal: 0.95, slow: 0.8 }, ja: { normal: 0.85, slow: 0.7 } };
/** The rest between two lines, in milliseconds: long enough to look for the card. */
const REST: Record<Lang, Record<Pace, number>> = { en: { normal: 450, slow: 700 }, ja: { normal: 500, slow: 800 } };

let english: EnglishTools | undefined;
let japanese: JapaneseTools | undefined;
const narrators: Partial<Record<Lang, Promise<Narrator>>> = {};

const englishTools = () => (english ??= { lexicon: new EnglishLexicon(new WordFile(path.join(FOLDER, 'en-words.tsv'))), guesser: new Guesser(path.join(FOLDER, 'spelling.safetensors')) });
const japaneseTools = () => (japanese ??= { splitter: new Splitter(), words: new WordFile(path.join(FOLDER, 'ja-words.txt')) });

/** What the voice will say for a card, sound by sound. Takes a few milliseconds and no model. */
export function speechFor(card: CardToRead): Speech {
  return card.lang === 'ja' ? japaneseSpeech(card.text, card.readings, japaneseTools(), card.yomi) : englishSpeech(card.text, card.readings, englishTools());
}

/** How a word of the speech sounds, in the spelling the reading book uses: みなかみ, HYOO-stuhn. */
export function soundsLike(speech: Speech, word: Speech['words'][number], lang: Lang): string {
  return lang === 'ja' ? (word.kana ?? '') : respelling(speech.sounds.slice(word.from, word.to), englishTools().lexicon);
}

export type Recording = {
  /** MP3, 24 kHz mono. */
  audio: Uint8Array;
  /** When each symbol of the speech starts, in milliseconds, and at the end how long the clip is. */
  startsMs: number[];
  durationMs: number;
  /** Processor time it took. */
  cpuMs: number;
};

export async function record(speech: Speech, how: { lang: Lang; voice: string; pace: Pace }): Promise<Recording> {
  const narrator = await (narrators[how.lang] ??= Narrator.open(FOLDER, how.lang).catch((error) => {
    delete narrators[how.lang];
    throw error;
  }));
  const before = process.cpuUsage();
  const said = await narrator.say(speech.sounds, how.voice, SPEED[how.lang][how.pace]);
  const { wave, starts } = finishWave(said, speech.lineBreaks, REST[how.lang][how.pace]);
  const audio = await encodeMp3(wave);
  const used = process.cpuUsage(before);
  const toMs = (samples: number) => Math.round((samples / SAMPLE_RATE) * 1000);
  return { audio, startsMs: starts.map(toMs), durationMs: toMs(wave.length), cpuMs: Math.round((used.user + used.system) / 1000) };
}
