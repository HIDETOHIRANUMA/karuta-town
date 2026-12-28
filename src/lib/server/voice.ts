import { createHash } from 'node:crypto';
import { record, soundsLike, speechFor, type CardToRead, type Pace, type Recording, type Speech } from '../reader';
import { surfacesUsed, type Lang } from '../reading-book';
import type { WordSpan } from '../word-spans';

export type VoicedClip = {
  key: string;
  url: string;
  spans: WordSpan[];
  durationMs: number;
  /** Reading-book words this card used. */
  applied: string[];
  /** Voiced just now; otherwise it was already there. */
  fresh: boolean;
};

export type ClipStore = {
  find: (key: string) => Promise<Pick<Recording, 'startsMs' | 'durationMs'> | null>;
  save: (key: string, voice: string, clip: Recording) => Promise<void>;
  /** Asked before anything is voiced. Throws to refuse. */
  allow: () => Promise<void>;
};

export type Manner = { lang: Lang; voice: string; pace: Pace };

/** Bump it to voice everything once more. */
const FORMAT = 'kt2';

/**
 * A clip is named after the sounds in it, not after the card's spelling. Teaching a word
 * changes the sounds of the cards that say it, and only those are voiced again.
 */
export function clipKey(speech: Speech, how: Manner): string {
  return createHash('sha256').update([FORMAT, how.voice, how.pace, speech.sounds, speech.lineBreaks].join('|')).digest('hex');
}

export function wordSpans(text: string, speech: Speech, startsMs: number[], lang: Lang): WordSpan[] {
  return speech.words.map((word) => ({
    start: word.start,
    end: word.end,
    timeMs: startsMs[word.from] ?? 0,
    text: text.slice(word.start, word.end),
    says: soundsLike(speech, word, lang),
    ...(word.stem ? { stem: { end: word.stem.end, says: soundsLike(speech, { ...word, to: word.stem.to }, lang) } } : {}),
    ...(word.taught ? { taught: true } : {}),
    ...(word.guess ? { guess: true } : {}),
  }));
}

/** Voice a card with its deck's reading book, or find the clip that already says exactly this. */
export async function voiceCard(card: CardToRead, how: Omit<Manner, 'lang'>, store: ClipStore): Promise<VoicedClip> {
  const manner = { ...how, lang: card.lang };
  const speech = speechFor(card);
  const key = clipKey(speech, manner);
  let clip = await store.find(key);
  const fresh = !clip;
  if (!clip) {
    await store.allow();
    const made = await record(speech, manner);
    await store.save(key, how.voice, made);
    clip = made;
  }
  return {
    key,
    url: `/api/clip/${key}.mp3`,
    spans: wordSpans(card.text, speech, clip.startsMs, card.lang),
    durationMs: clip.durationMs,
    applied: surfacesUsed(card.text, card.readings, card.lang),
    fresh,
  };
}
