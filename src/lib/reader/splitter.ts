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

const HIRAGANA = /^[ぁ-ゖー]+$/;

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
    return this.names(this.pieces(text), text);
  }

  /**
   * A town's name written in hiragana is in no dictionary, so it comes back cut in odd places.
   * か + ざみね: a phrase can't open with a particle, so the two are one name. みなかみの橋: the
   * name has swallowed the の, and 橋 is then taken for an ending (きょう); cut again from the の.
   */
  private names(all: Morpheme[], text: string): Morpheme[] {
    const out: Morpheme[] = [];
    for (let i = 0; i < all.length; i++) {
      const [m, next] = [all[i], all[i + 1]];
      const opens = !out.length || /^\s$/.test(out.at(-1)!.text.at(-1)!);
      if (opens && m.kind === '助詞' && next?.said === null && HIRAGANA.test(next.text)) {
        all[i + 1] = { ...next, start: m.start, text: m.text + next.text };
        continue;
      }
      if (m.detail === '固有名詞' && /^[ぁ-ゖー]+の$/.test(m.text) && next?.detail === '接尾' && next.text !== '市') {
        const cut = m.end - 1;
        const rest = this.split(text.slice(cut));
        if (rest[0].text === 'の') {
          out.push({ ...m, end: cut, text: m.text.slice(0, -1), spelled: m.spelled && m.spelled.slice(0, -1), said: m.said && m.said.slice(0, -1) });
          return [...out, ...rest.map((r) => ({ ...r, start: r.start + cut, end: r.end + cut }))];
        }
      }
      out.push(m);
    }
    return out;
  }

  private pieces(text: string): Morpheme[] {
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
