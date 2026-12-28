// A Japanese card into sounds. The town's reading book comes first, then the reading the
// author wrote on the card, then the dictionary. A name that none of them has is still read,
// kanji by kanji, and marked as a guess.

import { toHiragana } from '../kana';
import { segmentReadings, type ReadingEntry } from '../reading-book';
import { countKana, isCounter, numberValue } from './japanese-numbers';
import { kanaSounds, letterNames, spokenKana } from './kana-sounds';
import { SpeechBuilder, type Speech } from './speech';
import type { Morpheme, Splitter } from './splitter';
import type { WordFile } from './word-file';

export type JapaneseTools = { splitter: Splitter; words: WordFile };

type Unit = {
  /** Where it is on the card. */
  start: number;
  end: number;
  text: string;
  /** Hiragana as it is said (すいじょー) and as it is spelled (すいじょう). */
  said: string;
  spelled: string;
  kind: 'word' | 'pause' | 'line';
  taught?: boolean;
  guess?: boolean;
  /** One kanji read on its own: two of these side by side are a name the dictionary lacks. */
  lone?: boolean;
  /** The う of 行こう: it only makes the sound before it longer. */
  stretches?: boolean;
  /** A particle or an auxiliary: it closes a word, it never opens one. 春がきた has no がき in it. */
  closes?: boolean;
};

const KANA_ONLY = /^[ぁ-ゖァ-ヺー]+$/;
const KANJI = /[\p{Script=Han}々〆ヶ]/u;

/** Full-width letters and digits to plain ones, わ〜い to わーい. Nothing moves: every index stays valid. */
function flatten(text: string): string {
  return [...text]
    .map((c) => {
      const plain = c.normalize('NFKC');
      return plain.length === c.length ? plain : c;
    })
    .join('')
    .replace(/(?<=[ぁ-ゖァ-ヺー])[〜~]/g, 'ー');
}

const MARKS: Record<string, string> = { '、': ',', ',': ',', '。': '.', '.': '.', '．': '.', '!': '!', '?': '?', '…': '…', '‥': '…', ':': ',', ';': ',', '〜': '—', '~': '—', '―': '—', '—': '—', '-': '—' };
const SIGNS: Record<string, string> = { km: 'きろ', cm: 'せんち', mm: 'みり', m: 'めーとる', kg: 'きろ', g: 'ぐらむ', '%': 'ぱーせんと', '℃': 'ど', '°': 'ど', '&': 'あんど', '+': 'ぷらす' };
/** Verse counts are said syllable by syllable. */
const VERSE: Record<string, string> = { 五七五: 'ごしちご', 七五: 'しちご', 五七五七七: 'ごしちごしちしち' };

const NUMBER = /^(?:\d[\d,]*(?:\.\d+)?[百千万]?|[〇一二三四五六七八九十百千万]+)$/;
const isNumber = (m: Morpheme | undefined) => m !== undefined && (/^[\d,.]+$/.test(m.text) || (m.detail === '数' && NUMBER.test(m.text)));

/** Words of local cards that the dictionary splits or reads its own way. The town's book and the author's reading go first. */
const ON_CARDS: ReadingEntry[] = Object.entries({
  一番星: 'いちばんぼし', 木もれ日: 'こもれび', 登り窯: 'のぼりがま', 祭り太鼓: 'まつりだいこ', 味噌蔵: 'みそぐら', 醤油蔵: 'しょうゆぐら', 川霧: 'かわぎり', 水車小屋: 'すいしゃごや', 水車: 'すいしゃ',
  港町: 'みなとまち', 山道: 'やまみち', 城跡: 'しろあと', 曲がり角: 'まがりかど', 町角: 'まちかど', 古本市: 'ふるほんいち', 蚤の市: 'のみのいち', 目じるし: 'めじるし', 門前町: 'もんぜんまち', 県境: 'けんざかい',
  日本: 'にほん', 日本一: 'にほんいち', 日本海: 'にほんかい', 日本晴れ: 'にほんばれ', 日本酒: 'にほんしゅ', 八幡さま: 'はちまんさま', 八幡様: 'はちまんさま', 八幡さん: 'はちまんさん', 八幡宮: 'はちまんぐう', 八幡神社: 'はちまんじんじゃ',
  弘法大師: 'こうぼうだいし', 弘法: 'こうぼう', 和太鼓: 'わだいこ', 大太鼓: 'おおだいこ', 夜神楽: 'よかぐら', 鹿踊り: 'ししおどり', 精霊流し: 'しょうろうながし', 大漁旗: 'たいりょうばた', 大凧: 'おおだこ', 大銀杏: 'おおいちょう',
  子守歌: 'こもりうた', 子守唄: 'こもりうた', 盆歌: 'ぼんうた', 盆唄: 'ぼんうた', 土人形: 'つちにんぎょう', 花時計: 'はなどけい', だんご汁: 'だんごじる', いちご狩り: 'いちごがり', 朝採れ: 'あさどれ', 直売所: 'ちょくばいじょ',
  富士山: 'ふじさん', 富士山麓: 'ふじさんろく', 富士山頂: 'ふじさんちょう', ほたる: 'ほたる', つばめ: 'つばめ', 茶摘み: 'ちゃつみ', 河原: 'かわら', 仔牛: 'こうし', 仔馬: 'こうま', 仔犬: 'こいぬ', 仔猫: 'こねこ',
  語り部: 'かたりべ', 案内人: 'あんないにん', 座敷童子: 'ざしきわらし', 白鳥: 'はくちょう', 山女魚: 'やまめ', 秋桜: 'こすもす', 蒲公英: 'たんぽぽ', 二十四の瞳: 'にじゅうしのひとみ', 'Wi-Fi': 'わいふぁい',
}).map(([surface, reading]) => ({ surface, reading }));
/** A kanji that stands alone on a card: 畑の土 is not ど, 赤い実 is not じつ. */
const ALONE: Record<string, string> = { 土: 'つち', 実: 'み', 角: 'かど', 灯: 'ひ', 碑: 'ひ', 市場: 'いちば' };
/** 田んぼ道, だるま市, むかで山: after a word in kana these are words, not the endings どう, し and さん. */
const AFTER_KANA: Record<string, string> = { 道: 'みち', 市: 'いち', 上: 'うえ', 下: 'した', 歌: 'うた', 唄: 'うた', 山: 'やま', 島: 'じま', 谷: 'だに', 岩: 'いわ', 寺: 'でら', 祭: 'まつり', 村: 'むら' };
/** 大いちょう, 小えび, 大岩: before a word in hiragana or a kanji on its own the prefix is the native one. */
const BEFORE_NATIVE: Record<string, string> = { 大: 'おお', 小: 'こ' };
/** The second half of a compound is voiced: りんご狩り がり, 冬日和 びより, 滝桜 ざくら. */
const SECOND: Record<string, string> = {
  狩り: 'がり', 日和: 'びより', 汁: 'じる', 畑: 'ばたけ', 桜: 'ざくら', 柿: 'がき', 時計: 'どけい', 太鼓: 'だいこ', 豆腐: 'どうふ', 暮らし: 'ぐらし', 囃子: 'ばやし', 窯: 'がま', 雲: 'ぐも', 坂: 'ざか', 橋: 'ばし', 凧: 'だこ', 空: 'ぞら', 風呂: 'ぶろ',
};

/** Whether the piece before is the first half of a compound: りんご(狩り), 勇み(太鼓), but not 流れる(雲) or 私(桜). */
function opensCompound(before: Morpheme | undefined, earlier: Morpheme | undefined): boolean {
  if (before?.kind === '名詞') return before.detail !== '代名詞';
  if (before?.kind === '動詞') return /[いきぎしじちにひびみりえけげせぜてねべめれ]$/.test(before.text);
  // りん + ご: a word in kana that the dictionary cut in two.
  return before?.kind === '接頭詞' && /[ぁ-ゖー]$/.test(earlier?.text ?? '');
}

function homely(all: Morpheme[], i: number): string | undefined {
  const [before, m, after] = [all[i - 1], all[i], all[i + 1]];
  if (ALONE[m.text]) return KANJI.test(before?.text.at(-1) ?? '') || KANJI.test(after?.text[0] ?? '') ? undefined : ALONE[m.text];
  // 米作り, 米つく: rice, not the America of the news.
  if (m.text === '米' && !KANJI.test(before?.text.at(-1) ?? '')) return 'こめ';
  const afterNoun = before?.kind === '名詞' && before.detail !== '固有名詞';
  // 日曜市, 陶器市: a market. A city's 市 follows a name.
  if (m.text === '市' && afterNoun) return 'いち';
  if (m.text === '池' && before?.kind === '名詞' && !/[水整殿]$/.test(before.text)) return 'いけ';
  if (AFTER_KANA[m.text] && /[ぁ-ゖ]$/.test(before?.text ?? '') && (m.detail === '接尾' ? before.detail !== '固有名詞' : afterNoun)) return AFTER_KANA[m.text];
  if (SECOND[m.text] && opensCompound(before, all[i - 2])) return SECOND[m.text];
  // 夜が明ける, 夜も更けて: よ, not よる.
  if (m.text === '夜' && /^[がもは]$/.test(after?.text ?? '') && /^[明更]け/.test(all.slice(i + 2).find((next) => next.text.trim())?.text ?? '')) return 'よ';
  // お茶の香 is か; お香 is こう.
  if (m.text === '香' && before?.text === 'の') return 'か';
  return m.kind === '接頭詞' && (/^[ぁ-ゖ]/.test(after?.text ?? '') || (after?.kind === '名詞' && /^\p{Script=Han}$/u.test(after.text))) ? BEFORE_NATIVE[m.text] : undefined;
}

/** 風 + 峰: a kanji read on its own. After a place, 川 and 町 are ordinary endings. */
const isLone = (m: Morpheme) => m.kind === '名詞' && [...m.text].length === 1 && KANJI.test(m.text) && m.detail !== '数' && !(m.detail === '接尾' && m.finer !== '一般');

/** How a listed word is said. The dictionary leaves おとうと and ちょうちん in pieces when they are written in kana. */
function saidKana(m: Morpheme): string {
  const said = toHiragana(m.said!);
  return m.kind !== '動詞' && m.detail !== '固有名詞' && KANA_ONLY.test(m.text) ? spokenKana(said) : said;
}

/** Names in Latin letters that are said as words. Everything else is said letter by letter: NHK, PTA. */
const LATIN: Record<string, string> = { amplify: 'あんぷりふぁい', instagram: 'いんすたぐらむ', iphone: 'あいふぉん', ipad: 'あいぱっど', line: 'らいん', ok: 'おっけー', tiktok: 'てぃっくとっく', wifi: 'わいふぁい', youtube: 'ゆーちゅーぶ' };

/** How a word outside the dictionary is read, or "" when nothing can tell. */
function unlisted(text: string, splitter: Splitter): string {
  if (KANA_ONLY.test(text)) return toHiragana(text);
  if (/^[A-Za-z]+$/.test(text)) return LATIN[text.toLowerCase()] ?? letterNames(text);
  if ([...text].length < 2) return '';
  return [...text].map((c) => (KANA_ONLY.test(c) ? toHiragana(c) : toHiragana(splitter.split(c)[0]?.spelled ?? ''))).join('');
}

/** Words, numbers and pauses of a run of the card. `shift` turns an index of `text` into one of the card. */
function* units(text: string, morphemes: Morpheme[], splitter: Splitter, shift: (index: number) => number): Generator<Unit> {
  for (let i = 0; i < morphemes.length; i++) {
    const m = morphemes[i];
    const unit = (last: Morpheme, said: string, spelled = said, more: Partial<Unit> = {}): Unit => ({
      start: shift(m.start), end: shift(last.end), text: text.slice(m.start, last.end), said, spelled, kind: 'word', ...more,
    });
    if (/^\s+$/.test(m.text)) {
      yield unit(m, ',', ',', { kind: 'line' });
      continue;
    }
    if (isNumber(m) && /[^,.]/.test(m.text)) {
      let last = i;
      while (isNumber(morphemes[last + 1]) && NUMBER.test(text.slice(m.start, morphemes[last + 1].end).replace(/[,.]$/, ''))) last++;
      while (/[,.]$/.test(morphemes[last].text)) last--;
      const written = text.slice(m.start, morphemes[last].end);
      const [whole, part] = written.split('.');
      const value = numberValue(whole);
      if (value !== null && value < 100_000_000 && (last > i || /\d/.test(written) || isCounter(morphemes[i + 1]?.text))) {
        const next = morphemes[last + 1];
        const counter = !part && next && isCounter(next.text) ? next : null;
        // 4月1日 is ついたち; 1日 on its own is a day's length.
        const firstDay = value === 1 && counter?.text === '日' && morphemes[i - 1]?.text === '月';
        const kana = VERSE[written] ?? (part ? countKana(value, '点') + [...part].map((d) => countKana(Number(d), null)).join('') : firstDay ? 'ついたち' : countKana(value, counter?.text ?? null));
        i = counter ? last + 1 : last;
        // 1日中, 1年中: all day, all year.
        const through = counter && /[日年]/.test(counter.text) && morphemes[i + 1]?.text === '中';
        if (through) i++;
        yield unit(morphemes[i], spokenKana(kana) + (through ? 'じゅー' : ''), kana + (through ? 'じゅう' : ''));
        continue;
      }
    }
    if (m.said !== null && !(m.kind === '記号')) {
      // A phrase cannot open with a particle: へいのうえ is he, not e.
      const opens = m.kind === '助詞' && (i === 0 || /^\s+$/.test(morphemes[i - 1].text));
      const native = homely(morphemes, i);
      yield unit(m, native ? spokenKana(native) : opens ? toHiragana(m.text) : saidKana(m), native ?? toHiragana(m.spelled ?? m.said), { lone: isLone(m), stretches: m.kind === '助動詞' && m.text === 'う', closes: /^助/.test(m.kind) });
      continue;
    }
    const mark = MARKS[m.text[0]];
    if (SIGNS[m.text]) yield unit(m, SIGNS[m.text]);
    else if (mark) yield unit(m, mark, mark, { kind: 'pause' });
    else if (/[\p{L}\p{N}々〆ー]/u.test(m.text)) {
      const kana = unlisted(m.text, splitter);
      yield unit(m, spokenKana(kana), kana, { guess: !KANA_ONLY.test(m.text) });
    }
  }
}

const together = (group: Unit[]): Unit => ({
  ...group[0], end: group.at(-1)!.end, text: group.map((u) => u.text).join(''), said: group.map((u) => u.said).join(''), spelled: group.map((u) => u.spelled).join(''),
});

/** Pieces that are one word whatever a word list says: 行こ + う, and names cut into single kanji. */
function joinPieces(all: Unit[]): Unit[] {
  const out: Unit[] = [];
  for (const unit of all) {
    const last = out.at(-1);
    if (last?.kind === 'word' && last.end === unit.start && unit.stretches && !last.taught) out[out.length - 1] = together([last, { ...unit, said: 'ー' }]);
    else if (last?.lone && unit.lone && last.end === unit.start) out[out.length - 1] = { ...together([last, unit]), guess: true };
    else out.push(unit);
  }
  return out;
}

/** The voice learned from text cut into whole words: わたれ + ば is わたれば. */
function joinListed(all: Unit[], words: WordFile): Unit[] {
  const out: Unit[] = [];
  const plain = (unit: Unit | undefined) => unit?.kind === 'word' && !unit.taught && !unit.guess;
  for (let i = 0; i < all.length; ) {
    let end = i + 1;
    if (plain(all[i])) {
      let far = i + 1;
      while (far - i < 8 && plain(all[far]) && all[far].start === all[far - 1].end && (!all[i].closes || all[far].closes)) far++;
      while (far > end && !words.has(all.slice(i, far).map((u) => u.text).join(''))) far--;
      end = far;
    }
    out.push(together(all.slice(i, end)));
    i = end;
  }
  return out;
}

/** Stands in for a taught word while the card is split, so that 川 after a name is still がわ and は still わ. */
const PLACE = '稚内';

function cut(card: string, book: ReadingEntry[], { splitter }: JapaneseTools): Unit[] {
  const flat = flatten(card);
  const runs: { at: number; start: number; text: string; reading?: string; taught?: boolean }[] = [];
  let masked = '';
  let start = 0;
  const add = (text: string, reading?: string, taught = false) => {
    runs.push({ at: masked.length, start, text, reading, taught });
    masked += reading === undefined ? text : PLACE;
    start += text.length;
  };
  for (const { text, reading } of segmentReadings(flat, book, 'ja')) {
    if (reading !== undefined) add(text, reading, true);
    else for (const run of segmentReadings(text, ON_CARDS, 'ja')) add(run.text, run.reading);
  }
  const named = (run: (typeof runs)[number]): Unit => {
    const reading = toHiragana(run.reading!.replace(/\s+/g, ''));
    return { start: run.start, end: run.start + run.text.length, text: run.text, said: spokenKana(reading), spelled: reading, kind: 'word', taught: run.taught };
  };

  const morphemes = splitter.split(masked);
  const names = runs.filter((run) => run.reading !== undefined);
  const whole = names.every((run) => morphemes.some((m) => m.start === run.at && m.end === run.at + PLACE.length));
  const out: Unit[] = [];
  for (const run of runs) {
    if (run.reading !== undefined) out.push(named(run));
    else {
      const inside = whole ? morphemes.filter((m) => m.start >= run.at && m.end <= run.at + run.text.length) : splitter.split(run.text);
      const from = whole ? run.at : 0;
      out.push(...units(whole ? masked : run.text, inside, splitter, (index) => index - from + run.start));
    }
  }
  return out;
}

/**
 * The reading the author wrote on the card (yomi), used wherever it differs from the dictionary.
 * Kana on the card line up with the same kana in the reading, and what is left between them
 * reads the kanji. A phrase that does not line up keeps the dictionary's reading.
 */
function followYomi(all: Unit[], yomi: string): Unit[] {
  const phrases: Unit[][] = [[]];
  for (const unit of all) {
    if (unit.kind === 'word') phrases.at(-1)!.push(unit);
    else if (phrases.at(-1)!.length) phrases.push([]);
  }
  if (!phrases.at(-1)!.length) phrases.pop();
  const readings = toHiragana(yomi).split(/[^ぁ-ゖー]+/).filter(Boolean);
  const pairs: [Unit[], string][] = phrases.length === readings.length ? phrases.map((phrase, i) => [phrase, readings[i]]) : [[phrases.flat(), readings.join('')]];
  const fixed = new Map<Unit, Unit | null>();
  for (const [phrase, reading] of pairs) {
    // Two words that meet kanji to kanji (水上 + 川) share one stretch of the reading.
    const groups: Unit[][] = [];
    for (const unit of phrase) {
      const last = groups.at(-1)?.at(-1);
      const meets = last && last.end === unit.start && !last.taught && !unit.taught && !KANA_ONLY.test(last.text.at(-1)!) && !KANA_ONLY.test(unit.text[0]);
      if (meets) groups.at(-1)!.push(unit);
      else groups.push([unit]);
    }
    const pattern = groups.map(([first, ...more]) => `(${first.taught ? first.spelled : toHiragana([first, ...more].map((u) => u.text).join('')).replace(/[^ぁ-ゖー]+/g, '.+?')})`).join('');
    const found = new RegExp(`^${pattern}$`).exec(reading);
    if (!found) continue;
    groups.forEach((group, i) => {
      const read = found[i + 1];
      if (group[0].taught || read === group.map((u) => u.spelled).join('')) {
        for (const unit of group) fixed.set(unit, { ...unit, guess: false });
        return;
      }
      fixed.set(group[0], { ...together(group), said: spokenKana(read), spelled: read, guess: false });
      for (const unit of group.slice(1)) fixed.set(unit, null);
    });
  }
  return all.flatMap((unit) => fixed.get(unit) ?? (fixed.has(unit) ? [] : [unit]));
}

export function japaneseSpeech(text: string, book: ReadingEntry[], tools: JapaneseTools, yomi = ''): Speech {
  let all = joinPieces(cut(text, book, tools));
  if (yomi.trim()) all = followYomi(all, yomi);
  const speech = new SpeechBuilder();
  let clipped = false;
  for (const unit of joinListed(all, tools.words)) {
    if (unit.kind === 'line') speech.pause(',', true);
    else if (unit.kind === 'pause') speech.pause(unit.said);
    else {
      const sounds = kanaSounds(unit.said);
      // っ holds two words together: わっ + しょい.
      speech.word(sounds, unit, { space: !clipped && !sounds.startsWith('ʔ'), taught: unit.taught, guess: unit.guess, kana: unit.spelled });
      clipped = sounds.endsWith('ʔ');
      continue;
    }
    clipped = false;
  }
  return speech.finish();
}
