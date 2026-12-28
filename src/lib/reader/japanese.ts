// A Japanese card into sounds. The town's reading book comes first, then the reading the
// author wrote on the card, then the dictionary. A name that none of them has is still read,
// kanji by kanji, and marked as a guess.

import { moraCount, toHiragana } from '../kana';
import { segmentReadings, type ReadingEntry } from '../reading-book';
import { BY_RHYTHM, ON_CARDS } from './japanese-names';
import { countKana, countMany, isCounter, numberValue } from './japanese-numbers';
import { kanaSounds, letterNames, spokenKana, spokenWord } from './kana-sounds';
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

/** ヵ and ヶ look like kana and are read like kanji: 三ヶ月 かげつ, 関ヶ原 が. */
const KANA_ONLY = /^[ぁ-ゔァ-ヴー]+$/;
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

const NUMBER = /^(?:\d[\d,]*(?:\.\d+)?[百千万]?|[〇一二三四五六七八九十百千万]+|何[十百千万]*)$/;
const isNumber = (m: Morpheme | undefined) => m !== undefined && (/^[\d,.]+$/.test(m.text) || (m.detail === '数' && NUMBER.test(m.text)));

/** A kanji that stands alone on a card: 畑の土 is not ど, 赤い実 is not じつ, 海の幸 is not こう. */
const ALONE: Record<string, string> = { 土: 'つち', 実: 'み', 角: 'かど', 灯: 'ひ', 碑: 'ひ', 幸: 'さち', 殿: 'との', 市場: 'いちば' };
/** 田んぼ道, だるま市, むかで山: after a word in kana these are words, not the endings どう, し and さん. */
const AFTER_KANA: Record<string, string> = { 道: 'みち', 市: 'いち', 上: 'うえ', 下: 'した', 歌: 'うた', 唄: 'うた', 山: 'やま', 島: 'じま', 谷: 'だに', 岩: 'いわ', 寺: 'でら', 祭: 'まつり', 村: 'むら' };
/** After the name of a place: 木曽路, 馬籠宿, 犬山城, 野沢菜, 神田祭. */
const AFTER_NAME: Record<string, string> = { 路: 'じ', 宿: 'じゅく', 城: 'じょう', 菜: 'な', 祭: 'まつり' };
/** 大いちょう, 小えび, 大岩: before a word in hiragana or a kanji on its own the prefix is the native one. */
const BEFORE_NATIVE: Record<string, string> = { 大: 'おお', 小: 'こ' };
/** The second half of a compound is voiced: りんご狩り がり, 冬日和 びより, 滝桜 ざくら. */
const SECOND: Record<string, string> = {
  狩り: 'がり', 日和: 'びより', 汁: 'じる', 畑: 'ばたけ', 桜: 'ざくら', 柿: 'がき', 時計: 'どけい', 太鼓: 'だいこ', 豆腐: 'どうふ', 暮らし: 'ぐらし', 囃子: 'ばやし', 窯: 'がま', 雲: 'ぐも', 坂: 'ざか', 橋: 'ばし', 凧: 'だこ', 空: 'ぞら', 風呂: 'ぶろ',
  舟: 'ぶね', 瓦: 'がわら', 寿司: 'ずし', 鮨: 'ずし', 雛: 'びな', 笛: 'ぶえ', 菓子: 'がし', 細工: 'ざいく', 塚: 'づか', 蔵: 'ぐら', 星: 'ぼし', 霧: 'ぎり', 霞: 'がすみ',
};
/** The wind of a place or a time, and not a manner (京風, 昔風). */
const BLOWS = /[夜海川浜山谷朝秋春夏冬北南東西潮松峰葉]$/;

/** Whether the piece before is the first half of a compound: りんご(狩り), 勇み(太鼓), but not 流れる(雲) or 私(桜). */
function opensCompound(before: Morpheme | undefined, earlier: Morpheme | undefined): boolean {
  if (before?.kind === '名詞') return before.detail !== '代名詞' && before.detail !== '数';
  if (before?.kind === '動詞') return /[いきぎしじちにひびみりえけげせぜてねべめれ]$/.test(before.text);
  // りん + ご: a word in kana that the dictionary cut in two.
  return before?.kind === '接頭詞' && /[ぁ-ゖー]$/.test(earlier?.text ?? '');
}

function homely(all: Morpheme[], i: number): string | undefined {
  const [before, m, after] = [all[i - 1], all[i], all[i + 1]];
  if (ALONE[m.text]) return KANJI.test(before?.text.at(-1) ?? '') || KANJI.test(after?.text[0] ?? '') ? undefined : ALONE[m.text];
  // 米作り, 米つく: rice, not the America of the news.
  if (m.text === '米' && !KANJI.test(before?.text.at(-1) ?? '')) return 'こめ';
  const noun = before?.kind === '名詞';
  const named = noun && before.detail === '固有名詞';
  // 日曜市, 陶器市: a market. A city's 市 follows a name.
  if (m.text === '市' && ((noun && !named) || before?.text === 'な')) return 'いち';
  if (m.text === '池' && noun && !/[水整殿]$/.test(before.text)) return 'いけ';
  if (AFTER_NAME[m.text] && named) return AFTER_NAME[m.text];
  if (AFTER_KANA[m.text] && /[ぁ-ゖ]$/.test(before?.text ?? '') && (m.detail === '接尾' ? !named : noun && !named)) return AFTER_KANA[m.text];
  // 土塀道, 雪道, 通学道, but 自転車道 and 北海道.
  if (m.text === '道' && noun && (before.detail === '一般' || before.text === '通学') && !/車$/.test(before.text)) return 'みち';
  if (m.text === '焼' && noun) return 'やき';
  if (m.text === '風' && (!noun || BLOWS.test(before.text))) return 'かぜ';
  if (SECOND[m.text] && opensCompound(before, all[i - 2])) return SECOND[m.text];
  // 舟下り, 船祭り
  if (/^[舟船]$/.test(m.text) && after?.kind === '名詞' && /^(下り|くだり|祭り|まつり|遊び|渡御|漕ぎ|こぎ|小屋|大工|行列)/.test(after.text)) return 'ふな';
  if (m.text === '夜') {
    // 夜が明ける, 夜も更けて, 夜祭り, 夜道: よ, not よる. 夜九時 is よる.
    if (/^[がもは]$/.test(after?.text ?? '') && /^[明更]け/.test(all.slice(i + 2).find((next) => next.text.trim())?.text ?? '')) return 'よ';
    if (after?.kind === '名詞' && KANJI.test(after.text[0]) && !/^(数|代名詞|サ変接続|副詞可能)$/.test(after.detail)) return 'よ';
  }
  // お茶の香 is か; お香 is こう.
  if (m.text === '香' && before?.text === 'の') return 'か';
  // The stage of 清水 is in Kyoto. 佐渡の金山 was dug, 金山町 is a town.
  if (m.text === '清水' && all.some((other) => /^(舞台|京都|音羽)$/.test(other.text))) return 'きよみず';
  if (m.text === '金山' && !/^[町駅城橋]/.test(after?.text ?? '')) return 'きんざん';
  // 何だ, 何の, 何で: なん; 何が, 何を: なに.
  if (/^何で?$/.test(m.text) && (m.text === '何で' || /^[だでの]/.test(after?.text ?? ''))) return m.text.replace('何', 'なん');
  if (m.kind !== '接頭詞' || !after) return undefined;
  if (m.text === '御') return /[ぁ-ゖ]/.test(after.text) ? 'お' : undefined;
  return /^[ぁ-ゖ]/.test(after.text) || (after.kind === '名詞' && /^\p{Script=Han}$/u.test(after.text)) ? BEFORE_NATIVE[m.text] : undefined;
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
  // 虹ヶ丘
  if (text === 'ヶ' || text === 'ケ') return 'が';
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
        const firstDay = value === 1 && counter?.text === '日' && /月$/.test(morphemes[i - 1]?.text ?? '');
        const count = written.startsWith('何') ? countMany : countKana;
        const kana = VERSE[written] ?? (part ? countKana(value, '点') + [...part].map((d) => countKana(Number(d), null)).join('') : firstDay ? 'ついたち' : count(value, counter?.text ?? null));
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
      const listed = toHiragana(m.spelled ?? m.said);
      yield unit(m, native ? spokenKana(native) : opens ? toHiragana(m.text) : saidKana(m), native ?? listed, { lone: isLone(m) && (native ?? listed) === listed, stretches: m.kind === '助動詞' && m.text === 'う', closes: /^助/.test(m.kind) });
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
    return { start: run.start, end: run.start + run.text.length, text: run.text, said: spokenWord(run.text, reading), spelled: reading, kind: 'word', taught: run.taught };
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

/** Of two readings, the one that makes the line five or seven: 紅葉かな is もみじかな. */
function keepRhythm(all: Unit[]): Unit[] {
  const out = [...all];
  const fits = (morae: number) => morae === 5 || morae === 7;
  for (let start = 0, end = 0; start < all.length; start = end + 1) {
    for (end = start; end < all.length && all[end].kind !== 'line'; ) end++;
    const morae = all.slice(start, end).reduce((n, unit) => n + (unit.kind === 'word' ? moraCount(unit.spelled) : 0), 0);
    if (fits(morae)) continue;
    for (let i = start; i < end; i++) {
      const unit = all[i];
      const others = unit.taught ? undefined : BY_RHYTHM[unit.text];
      // 日本語 and 紅葉狩り are words of their own, with one reading.
      const alone = i + 1 === end || all[i + 1].closes || all[i + 1].kind === 'pause';
      const other = alone && others?.includes(unit.spelled) ? others.find((reading) => fits(morae - moraCount(unit.spelled) + moraCount(reading))) : undefined;
      if (!other) continue;
      out[i] = { ...unit, said: spokenKana(other), spelled: other };
      break;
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
    const pattern = groups.map(([first, ...more]) => `(${first.taught ? first.spelled : toHiragana([first, ...more].map((u) => u.text).join('')).replace(/[^ぁ-ゔー]+/g, '.+?')})`).join('');
    const found = new RegExp(`^${pattern}$`).exec(reading);
    if (!found) continue;
    groups.forEach((group, i) => {
      const read = found[i + 1];
      if (group[0].taught || read === group.map((u) => u.spelled).join('')) {
        for (const unit of group) fixed.set(unit, { ...unit, guess: false });
        return;
      }
      const one = together(group);
      fixed.set(group[0], { ...one, said: spokenWord(one.text, read), spelled: read, guess: false });
      for (const unit of group.slice(1)) fixed.set(unit, null);
    });
  }
  return all.flatMap((unit) => fixed.get(unit) ?? (fixed.has(unit) ? [] : [unit]));
}

export function japaneseSpeech(text: string, book: ReadingEntry[], tools: JapaneseTools, yomi = ''): Speech {
  let all = keepRhythm(joinPieces(cut(text, book, tools)));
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
