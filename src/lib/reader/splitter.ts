// Cuts Japanese into words and looks up how each is read. The splitter (lindera, MIT) and its
// dictionary (IPADIC) are one WebAssembly file: nothing to compile, the same on every machine.

import { TokenizerBuilder, type Tokenizer } from 'lindera-wasm-ipadic-nodejs';
import { spokenKana } from './kana-sounds';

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

/**
 * What young children write in kana. The dictionary lists these words in kanji, so in kana it cuts them up and takes
 * は and へ for particles: はは is said ha-wa, なのはな na-no-wa-na. A bar keeps two vowels from running together.
 */
const IN_KANA = new Map(
  (
    'あかとんぼ ほたる つばめ いのしし こうのとり はくちょう てんとうむし かぶとむし すずむし あげは あげはちょう ひがんばな あさがお こすもす さざんか なのはな れんこん とまと とうふ なっとう そうめん きりたんぽ だんご おだんご はなみだんご ' +
    'ぼたもち ようかん せんべい おせんべい しんちゃ しんまい たまご おにぎり おむすび わた|あめ ほしがき おはやし どんどやき ちょうちん とうろう かやぶき ため|いけ あさやけ ゆうやけ ゆうだち おおゆき たいふう かみなり しもばしら にほんばれ ' +
    'おばあちゃん おじいちゃん おにいちゃん おねえちゃん おかあさん おとうさん いもうと おとうと はは ちちはは きんぎょ なつまつり あきまつり ぼんおどり はなびたいかい おめん おぞうに かがみもち おとしだま たこ|あげ はねつき こままわし かきぞめ ' +
    'せつぶん ひなまつり かぶと かしわもち おぼん おつきみ じゅうごや としこしそば ゆきがっせん そりすべり すきーじょう うんどうかい えんそく がっこう えき|まえ でんしゃ とうだい しおひがり おんせん おしろ いしがき とり|い こまいぬ おじぞうさま ' +
    'おじぞうさん おいなりさん だいぶつ めがねばし すいしゃ ちゃばたけ いねかり とらくたー だがしや おつきさま おへそ おはなみ おはなし はらっぱ はっぱ はまぐり へいわ たいへいよう ちへいせん すいへいせん しょうてんがい おまつり おみこし あさ くさ にわ かぞく'
  )
    .split(' ')
    .map((word) => [word.replaceAll('|', ''), word.split('|').map(spokenKana).join('')]),
);

/** Puts the words of IN_KANA back together where the dictionary's cuts fall on both of their ends: 朝がおそい stays as it is. */
function inKana(all: Morpheme[]): Morpheme[] {
  const out: Morpheme[] = [];
  for (let i = 0; i < all.length; ) {
    let found: Morpheme | undefined;
    let next = i + 1;
    for (let end = i, text = ''; end < all.length && end < i + 8 && HIRAGANA.test(all[end].text); end++) {
      text += all[end].text;
      const said = IN_KANA.get(text);
      if (!said) continue;
      found = { start: all[i].start, end: all[end].end, text, kind: '名詞', detail: '一般', finer: '*', spelled: text, said };
      next = end + 1;
    }
    out.push(found ?? all[i]);
    i = next;
  }
  return out;
}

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
    let pieces = this.pieces(text);
    // The list has 吉野ケ里 with a big ケ only, and 八ヶ岳 with a small one.
    if (pieces.some((m) => m.said === null && m.text === 'ヶ')) {
      const other = this.pieces(text.replaceAll('ヶ', 'ケ'));
      if (!other.some((m) => m.said === null && m.text === 'ケ')) pieces = other.map((m) => ({ ...m, text: text.slice(m.start, m.end) }));
    }
    return this.names(inKana(pieces), text);
  }

  /**
   * A town's name written in hiragana is in no dictionary, so it comes back cut in odd places.
   * か + ざみね: a phrase can't open with a particle, so the two are one name. みなかみの橋: the
   * name has swallowed the の, and 橋 is then taken for an ending (きょう); cut again from the の.
   * The same with 春の in 春の山, which a list of places has as はるの.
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
      if (m.detail === '固有名詞' && ((/^[ぁ-ゖー]+の$/.test(m.text) && next?.detail === '接尾' && next.text !== '市') || (/\p{Script=Han}の$/u.test(m.text) && next))) {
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
