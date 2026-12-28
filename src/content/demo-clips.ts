// The front page's lesson, ready to play: the first card of each sample town before and after
// the visitor teaches it one name. Made by npm run demo:clips with the same reader that voices
// every other card, and served as files, so most visits never wake the server.

import type { Clip } from '@/components/voice/useClipPlayer';
import type { ReadingEntry } from '@/lib/reading-book';
import type { SampleDeck } from './sample-decks';
import generated from './demo-clips.json';

const CLIPS = generated as Record<string, Clip>;

export const demoClipName = (deck: SampleDeck, taught: boolean) => `${deck.key}:${taught ? 'after' : 'before'}`;

/** The clip made ahead for this reading book, or null when the visitor taught something else. */
export function demoClip(deck: SampleDeck, book: ReadingEntry[]): Clip | null {
  const added = book.filter((r) => !deck.readings.includes(r));
  if (!added.length) return CLIPS[demoClipName(deck, false)] ?? null;
  const { surface, reading } = deck.lesson;
  const lesson = added.length === 1 && book.length === deck.readings.length + 1 && added[0].surface === surface && added[0].reading === reading;
  return lesson ? (CLIPS[demoClipName(deck, true)] ?? null) : null;
}
