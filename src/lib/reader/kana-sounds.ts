// Japanese kana into sounds, with the table and rules of cutlet (Paul O'Leary McCann, MIT)
// as misaki adapted them, because that is what the voice model learned from.

import { toHiragana } from '../kana';

const TABLE = new Map(
  `ぁa あa ぃi いi ぅɯ うɯ ぇe えe ぉo おo かka がɡa きkʲi ぎɡʲi くkɯ ぐɡɯ けke げɡe こko ごɡo さsa ざʣa しɕi じʥi すsɨ ずzɨ せse ぜʣe そso ぞʣo
   たta だda ちʨi ぢʥi つʦɨ づzɨ てte でde とto どdo なna にɲi ぬnɯ ねne のno はha ばba ぱpa ひçi びbʲi ぴpʲi ふɸɯ ぶbɯ ぷpɯ へhe べbe ぺpe ほho ぼbo ぽpo
   まma みmʲi むmɯ めme もmo ゃja やja ゅjɯ ゆjɯ ょjo よjo らɾa りɾʲi るɾɯ れɾe ろɾo ゎβa わβa ゐi ゑe をo ゔvɯ ゕka ゖke
   いぇje うぃβi うぇβe うぉβo きぇkʲe きゃkʲa きゅkʲɨ きょkʲo ぎゃɡʲa ぎゅɡʲɨ ぎょɡʲo くぁkᵝa くぃkᵝi くぇkᵝe くぉkᵝo ぐぁɡᵝa ぐぃɡᵝi ぐぇɡᵝe ぐぉɡᵝo
   しぇɕe しゃɕa しゅɕɨ しょɕo じぇʥe じゃʥa じゅʥɨ じょʥo ちぇʨe ちゃʨa ちゅʨɨ ちょʨo ぢゃʥa ぢゅʥɨ ぢょʥo つぁʦa つぃʦʲi つぇʦe つぉʦo
   てぃtʲi てゅtʲɨ でぃdʲi でゅdʲɨ とぅtɯ どぅdɯ にぇɲe にゃɲa にゅɲɨ にょɲo ひぇçe ひゃça ひゅçɨ ひょço びゃbʲa びゅbʲɨ びょbʲo ぴゃpʲa ぴゅpʲɨ ぴょpʲo
   ふぁɸa ふぃɸʲi ふぇɸe ふぉɸo ふゅɸʲɨ ふょɸʲo みゃmʲa みゅmʲɨ みょmʲo りゃɾʲa りゅɾʲɨ りょɾʲo ゔぁva ゔぃvʲi ゔぇve ゔぉvo ゔゅbʲɨ ゔょbʲo`
    .trim()
    .split(/\s+/)
    .map((pair) => {
      const kana = /^[ぁ-ゖ]+/.exec(pair)![0];
      return [kana, pair.slice(kana.length)] as const;
    }),
);

/** ん takes the place of the sound after it: さんぽ sampo, さんか saŋka. */
function nasal(next: string | undefined): string {
  if (!next) return 'ɴ';
  if ('mpb'.includes(next)) return 'm';
  if ('kɡ'.includes(next)) return 'ŋ';
  if ('ɲʨʥ'.includes(next)) return 'ɲ';
  return 'ntdɾz'.includes(next) ? 'n' : 'ɴ';
}

/** One word written the way it is said (がっこー), in the voice model's alphabet (ɡaʔkoː). */
export function kanaSounds(word: string): string {
  const kana = [...toHiragana(word)];
  let out = '';
  for (let i = 0; i < kana.length; i++) {
    const pair = kana[i] + (kana[i + 1] ?? '');
    if (TABLE.has(pair) && pair.length > kana[i].length) {
      out += TABLE.get(pair);
      i++;
    } else if (kana[i] === 'ー') out += 'ː';
    else if (kana[i] === 'っ') out += 'ʔ';
    else if (kana[i] === 'ん') out += nasal(TABLE.get(kana[i + 1])?.[0]);
    else out += TABLE.get(kana[i]) ?? '';
  }
  return out;
}

const ROWS: Record<string, string> = {
  あ: 'あかさたなはまやらわがざだばぱぁゃ',
  い: 'いきしちにひみりぎじぢびぴぃ',
  う: 'うくすつぬふむゆるぐずづぶぷぅゅ',
  え: 'えけせてねへめれげぜでべぺぇ',
  お: 'おこそとのほもよろをごぞどぼぽぉょ',
};
const vowelOf = (kana: string) => (kana ? Object.keys(ROWS).find((v) => ROWS[v].includes(kana)) : undefined);

/** The way a written reading is said: とうきょう → とーきょー, せんせい → せんせー. */
export function spokenKana(reading: string): string {
  let out = '';
  for (const c of toHiragana(reading)) {
    const before = vowelOf(out.at(-1) ?? '');
    const longer = before && (c === before || (before === 'お' && c === 'う') || (before === 'え' && c === 'い'));
    out += longer ? 'ー' : c;
  }
  return out;
}

/** Kanji whose own reading opens with a vowel. In 子牛 or 立石 that vowel starts a new word: ko-ushi, tate-ishi, and not a long ko or te. */
const OPENS_WITH_VOWEL = new Map(
  (
    '石いし 犬いぬ 池いけ 糸いと 磯いそ 泉いずみ 岩いわ 家いえ 芋いも 色いろ 稲いね 板いた 市いち 入いり 入い 上うえ 浦うら 海うみ 梅うめ 歌うた 唄うた 馬うま 牛うし 魚うお 瓜うり 内うち 打うち 売うり 裏うら 植うえ 兎うさぎ 渦うず 腕うで 漆うるし 臼うす ' +
    '受うけ 浮うき 埋うめ 生うま 枝えだ 絵え 江え 丘おか 岡おか 沖おき 奥おく 鬼おに 帯おび 音おと 男おとこ 女おんな 親おや 織おり 踊おど 泳およ 雨あめ 秋あき 赤あか 青あお 足あし 穴あな 網あみ 鮎あゆ 藍あい 嵐あらし 遊あそ 朝あさ'
  )
    .split(' ')
    .map((pair) => [pair, pair[0]] as const),
);

/** The way a word of the card is said, when its reading is not the dictionary's own: 仔牛 is こうし, not こーし. */
export function spokenWord(surface: string, reading: string): string {
  // Kana on the card are the same kana in the reading; what is left between them reads the kanji.
  const runs = toHiragana(surface).match(/[ぁ-ゔー]+|[^ぁ-ゔー]+/g) ?? [];
  const found = new RegExp(`^${runs.map((run) => (/[ぁ-ゔー]/.test(run) ? `(${run})` : '(.+?)')).join('')}$`).exec(reading);
  if (!found) return spokenKana(reading);
  const parts = runs.flatMap((run, i) => {
    const said = found[i + 1];
    const cuts = [...run].slice(1).flatMap((kanji) =>
      [...OPENS_WITH_VOWEL].filter(([, of]) => of === kanji).map(([pair]) => said.indexOf(pair.slice(1), 1)).filter((at) => at > 0),
    );
    const at = cuts[0];
    return at ? [said.slice(0, at), said.slice(at)] : [said];
  });
  return parts.map(spokenKana).join('');
}

const LETTER_NAMES = 'えー びー しー でぃー いー えふ じー えいち あい じぇー けー える えむ えぬ おー ぴー きゅー あーる えす てぃー ゆー ぶい だぶりゅー えっくす わい ぜっと'.split(' ');

/** "JR" in a Japanese card: じぇーあーる. */
export function letterNames(word: string): string {
  return [...word.toUpperCase()].map((c) => LETTER_NAMES[c.charCodeAt(0) - 65] ?? '').join('');
}
