// A dictionary file with one entry per line, sorted by bytes. It is searched where it lies
// in memory, so a cold start reads 7 MB and parses nothing.

import { readFileSync } from 'node:fs';

const NEWLINE = 10;
const TAB = 9;

export class WordFile {
  private readonly bytes: Buffer;

  constructor(source: string | Buffer) {
    this.bytes = typeof source === 'string' ? readFileSync(source) : source;
  }

  /** What follows the word on its line ("" in a plain word list), or null when it is not listed. */
  find(word: string): string | null {
    const want = Buffer.from(word, 'utf8');
    let low = 0;
    let high = this.bytes.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      const start = middle === 0 ? 0 : this.bytes.lastIndexOf(NEWLINE, middle - 1) + 1;
      let end = this.bytes.indexOf(NEWLINE, middle);
      if (end < 0) end = this.bytes.length;
      let key = this.bytes.indexOf(TAB, start);
      if (key < 0 || key > end) key = end;
      const order = want.compare(this.bytes, start, key);
      if (order === 0) return this.bytes.toString('utf8', Math.min(key + 1, end), end);
      if (order < 0) high = start;
      else low = end + 1;
    }
    return null;
  }

  has(word: string): boolean {
    return this.find(word) !== null;
  }
}
