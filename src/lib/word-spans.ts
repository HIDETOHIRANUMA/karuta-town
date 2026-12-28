// Where the voice is on the card. The model that speaks reports how long it gave every sound,
// so each word's time is exact. The same spans drive the highlight while a card is read, and
// the word a child taps to say "that is not how we say it".

export type WordSpan = {
  /** Where the word is in the card text (UTF-16 indices). */
  start: number;
  end: number;
  /** When the voice starts saying it, in milliseconds. */
  timeMs: number;
  text: string;
  /** How the voice says it now, spelled the way the reading book spells: みなかみ, HYOO-stuhn. */
  says?: string;
  /** The name alone when an 's follows it: "Houston's" is a question about Houston. */
  stem?: { end: number; says: string };
  /** Read from the reading book. */
  taught?: boolean;
  /** No dictionary has it, so the voice is guessing. */
  guess?: boolean;
};

/** The word being spoken at a moment of playback. */
export function spanAt(spans: WordSpan[], ms: number): WordSpan | null {
  let current: WordSpan | null = null;
  for (const s of spans) {
    if (s.timeMs <= ms) current = s;
    else break;
  }
  return current;
}

/**
 * The whole card as the voice reads it, in kana, with a space where the card has one, so a
 * card without a written reading can still be counted 5・7・5 and checked against its letter.
 */
export function spokenLine(text: string, spans: WordSpan[]): string {
  let out = '';
  let at = 0;
  for (const s of [...spans].sort((a, b) => a.start - b.start)) {
    if (/\s/.test(text.slice(at, s.start))) out += ' ';
    out += s.says ?? '';
    at = s.end;
  }
  return out;
}
