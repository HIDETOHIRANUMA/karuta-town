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

const LETTER_NAMES = 'えー びー しー でぃー いー えふ じー えいち あい じぇー けー える えむ えぬ おー ぴー きゅー あーる えす てぃー ゆー ぶい だぶりゅー えっくす わい ぜっと'.split(' ');

/** "JR" in a Japanese card: じぇーあーる. */
export function letterNames(word: string): string {
  return [...word.toUpperCase()].map((c) => LETTER_NAMES[c.charCodeAt(0) - 65] ?? '').join('');
}
