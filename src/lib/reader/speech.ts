// What the voice is asked to say, still tied to the card it came from.

/** One word (or number, or taught name) of the card and the stretch of sounds that says it. */
export type SpokenWord = {
  /** Where the word is in the card text (UTF-16 indices). */
  start: number;
  end: number;
  /** Where it is in `Speech.sounds`. */
  from: number;
  to: number;
  /** Read from the town's reading book. */
  taught: boolean;
  /** No dictionary has it: the voice is guessing. */
  guess: boolean;
  /** English only: where the name ends in "Houston's", in the card text and in the sounds. */
  stem?: { end: number; to: number };
  /** Japanese only: how the word is read, in hiragana ("" when nothing knows). */
  kana?: string;
};

export type Speech = {
  /** The whole card in the voice model's alphabet, one symbol per character. */
  sounds: string;
  words: SpokenWord[];
  /** The pauses between the lines of the verse: indices of their marks in `sounds`. */
  lineBreaks: number[];
};

/** Lays words and marks end to end and keeps track of where each one went. */
export class SpeechBuilder {
  private sounds = '';
  private readonly words: SpokenWord[] = [];
  private readonly lineBreaks: number[] = [];

  word(sounds: string, at: { start: number; end: number }, how: { space: boolean; taught?: boolean; guess?: boolean; owner?: { letters: number; sounds: number }; kana?: string }): void {
    // A word nobody can read is still a word of the card: the page asks the town for it.
    if (!sounds && !how.guess) return;
    if (how.space && sounds && this.sounds && !this.sounds.endsWith(' ')) this.sounds += ' ';
    const from = this.sounds.length;
    this.sounds += sounds;
    const to = this.sounds.length;
    this.words.push({
      start: at.start,
      end: at.end,
      from,
      to,
      taught: how.taught ?? false,
      guess: how.guess ?? false,
      ...(how.owner ? { stem: { end: at.end - how.owner.letters, to: to - how.owner.sounds } } : {}),
      ...(how.kana === undefined ? {} : { kana: how.kana }),
    });
  }

  /** A pause mark sits on the word before it. Two in a row are one pause, the longer one. */
  pause(mark: string, lineBreak = false): void {
    if (!this.sounds) return;
    const last = this.sounds.at(-1)!;
    if (',;:.!?—…'.includes(last)) {
      if (last === ',' && mark !== ',') this.sounds = this.sounds.slice(0, -1) + mark;
    } else {
      this.sounds += mark;
    }
    const at = this.sounds.length - 1;
    if (lineBreak && !this.lineBreaks.includes(at)) this.lineBreaks.push(at);
  }

  /** A verse rarely ends in a full stop; the voice needs one to come to rest. */
  finish(): Speech {
    const last = this.sounds.at(-1) ?? '';
    if (last === ',' || last === ';' || last === ':' || last === '—') this.sounds = this.sounds.slice(0, -1) + '.';
    else if (last && !'.!?…'.includes(last)) this.sounds += '.';
    return { sounds: this.sounds, words: this.words, lineBreaks: this.lineBreaks.filter((at) => at < this.sounds.length - 1) };
  }
}
