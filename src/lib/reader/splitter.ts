// Cuts Japanese into words and looks up how each is read. The splitter (lindera, MIT) and its
// dictionary (IPADIC) are one WebAssembly file: nothing to compile, the same on every machine.

import { TokenizerBuilder, type Tokenizer } from 'lindera-wasm-ipadic-nodejs';

export type Morpheme = {
  /** Where it is in the text (UTF-16 indices). */
  start: number;
  end: number;
  text: string;
  /** Part of speech, coarse to fine: 名詞, 接尾, 地域. */
  kind: string;
  detail: string;
  finer: string;
  /** Katakana as it is spelled (スイジョウ) and as it is said (スイジョー), or null when it is not listed. */
  spelled: string | null;
  said: string | null;
};

export class Splitter {
  private readonly tokenizer: Tokenizer;

  constructor() {
    const builder = new TokenizerBuilder();
    builder.setDictionary('embedded://ipadic');
    builder.setMode('normal');
    builder.setKeepWhitespace(true);
    this.tokenizer = builder.build();
  }

  split(text: string): Morpheme[] {
    let at = 0;
    return this.tokenizer.tokenize(text).map((token) => {
      const surface = token.surface;
      const details = token.details;
      const listed = !token.is_unknown && details[8] !== undefined && details[8] !== '*';
      token.free();
      const start = Math.max(at, text.indexOf(surface, at));
      at = start + surface.length;
      return { start, end: at, text: surface, kind: details[0] ?? '', detail: details[1] ?? '', finer: details[2] ?? '', spelled: listed ? details[7] : null, said: listed ? details[8] : null };
    });
  }
}
