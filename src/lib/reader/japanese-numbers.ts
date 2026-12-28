// Numbers with their counters: 三匹 さんびき, 1947年 せんきゅうひゃくよんじゅうしちねん, 四月 しがつ.

const DIGITS = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
const KANJI = '〇一二三四五六七八九';
const UNITS: Record<string, number> = { 十: 10, 百: 100, 千: 1000 };

/** The value of "1,947", "千九百四十七" or "三", or null when it is not a number. */
export function numberValue(written: string): number | null {
  if (/^\d[\d,]*$/.test(written)) return Number(written.replaceAll(',', ''));
  const mixed = /^(\d[\d,]*)([百千万])$/.exec(written);
  if (mixed) return Number(mixed[1].replaceAll(',', '')) * (mixed[2] === '万' ? 10_000 : UNITS[mixed[2]]);
  if (written.startsWith('何')) return numberValue(written.replace('何', '三'));
  if (!/^[〇一二三四五六七八九十百千万]+$/.test(written)) return null;
  if (/^[〇一二三四五六七八九]{2,}$/.test(written)) return Number([...written].map((c) => KANJI.indexOf(c)).join(''));
  const [high, low] = written.includes('万') ? written.split('万') : ['', written];
  const small = (part: string) => {
    let total = 0;
    let digit = 0;
    for (const c of part) {
      if (UNITS[c]) {
        total += (digit || 1) * UNITS[c];
        digit = 0;
      } else digit = KANJI.indexOf(c);
    }
    return total + digit;
  };
  return (written.includes('万') ? (small(high) || 1) * 10_000 : 0) + small(low);
}

function numberKana(n: number): string {
  if (n === 0) return 'ぜろ';
  if (n >= 10_000) return `${numberKana(Math.floor(n / 10_000))}まん${n % 10_000 ? numberKana(n % 10_000) : ''}`;
  const place = (digit: number, unit: string, changed: Record<number, string>) => (digit === 0 ? '' : (changed[digit] ?? (digit === 1 ? '' : DIGITS[digit]) + unit));
  return (
    place(Math.floor(n / 1000), 'せん', { 3: 'さんぜん', 8: 'はっせん' }) +
    place(Math.floor(n / 100) % 10, 'ひゃく', { 3: 'さんびゃく', 6: 'ろっぴゃく', 8: 'はっぴゃく' }) +
    place(Math.floor(n / 10) % 10, 'じゅう', {}) +
    DIGITS[n % 10]
  );
}

const VOICED: Record<string, string> = { は: 'ば', ひ: 'び', ふ: 'ぶ', ほ: 'ぼ', か: 'が', け: 'げ', そ: 'ぞ' };
const POPPED: Record<string, string> = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', ほ: 'ぽ' };
const COUNTERS: Record<string, string> = {
  匹: 'ひき', 本: 'ほん', 杯: 'はい', 泊: 'はく', 分: 'ふん', 票: 'ひょう', 回: 'かい', 階: 'かい', 個: 'こ', 軒: 'けん', 曲: 'きょく', 歳: 'さい', 才: 'さい', 冊: 'さつ', 足: 'そく', 隻: 'せき',
  発: 'はつ', 歩: 'ほ', 俵: 'ひょう', 升: 'しょう', 尺: 'しゃく', 里: 'り', 周年: 'しゅうねん', 粒: 'つぶ', 晩: 'ばん', 頭: 'とう', 点: 'てん', 丁: 'ちょう', 着: 'ちゃく', 年: 'ねん', 人: 'にん', 月: 'がつ', 時: 'じ', 日: 'にち', 番: 'ばん', 枚: 'まい', 羽: 'わ', 円: 'えん', 度: 'ど', 台: 'だい', 名: 'めい', 周: 'しゅう', 丁目: 'ちょうめ', 年生: 'ねんせい', つ: 'つ', 首: 'しゅ', 句: 'く', 週: 'しゅう', か月: 'かげつ', ヶ月: 'かげつ',
};
/** Counts that are words of their own. */
const WHOLE: Record<string, Record<number, string>> = {
  人: { 1: 'ひとり', 2: 'ふたり' },
  粒: { 1: 'ひとつぶ', 2: 'ふたつぶ' },
  晩: { 1: 'ひとばん', 2: 'ふたばん', 3: 'みばん' },
  時: { 0: 'れいじ' },
  つ: { 1: 'ひとつ', 2: 'ふたつ', 3: 'みっつ', 4: 'よっつ', 5: 'いつつ', 6: 'むっつ', 7: 'ななつ', 8: 'やっつ', 9: 'ここのつ' },
  日: { 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 14: 'じゅうよっか', 20: 'はつか', 24: 'にじゅうよっか' },
};
/** 4, 7 and 9 change their own name before some counters: 四月 しがつ, 四時 よじ. */
const NAMED: Record<string, Record<number, string>> = {
  月: { 4: 'し', 7: 'しち', 9: 'く' }, 時: { 4: 'よ', 7: 'しち', 9: 'く' }, 人: { 4: 'よ', 7: 'しち' }, 年: { 4: 'よ', 7: 'しち' }, 年生: { 4: 'よ' }, 円: { 4: 'よ' }, 日: { 7: 'しち', 9: 'く' }, 里: { 4: 'よ', 7: 'しち', 9: 'く' },
};

export const isCounter = (word: string) => word in COUNTERS || (word.length > 1 && word.endsWith('間') && word.slice(0, -1) in COUNTERS);

/** A number and what it counts, in hiragana. */
export function countKana(n: number, counter: string | null): string {
  if (!counter) return numberKana(n);
  // 三分間, 四時間, 二日間: the count, and then how long it lasts.
  if (counter.endsWith('間')) return `${countKana(n, counter.slice(0, -1))}かん`;
  const whole = WHOLE[counter]?.[n];
  if (whole) return whole;
  let said = numberKana(n);
  let unit = COUNTERS[counter];
  const ones = n % 10;
  const named = NAMED[counter]?.[ones];
  if (named) said = said.slice(0, said.length - DIGITS[ones].length) + named;
  const first = unit[0];
  const breathy = first in POPPED;
  const sharp = /[かきくけこ]/.test(first);
  const clipped = breathy || sharp || /[さしすせそたちつてと]/.test(first);
  // いち, はち, じゅう (and ろく, ひゃく before h and k) are cut short: いっぴき, はっさい, じゅっかい.
  const cut = /(いち|はち|じゅう|ろく|ひゃく|びゃく|ぴゃく)$/.exec(said)?.[1];
  if (clipped && cut && (breathy || sharp || /いち|はち|じゅう/.test(cut))) {
    said = said.slice(0, -1) + 'っ';
    if (breathy) unit = POPPED[first] + unit.slice(1);
  } else if (/(さん|[せぜ]ん|まん)$/.test(said)) {
    if (breathy) unit = (['分', '泊', '発', '歩'].includes(counter) ? POPPED : VOICED)[first] + unit.slice(1);
    else if (['階', '軒', '足'].includes(counter)) unit = VOICED[first] + unit.slice(1);
    else if (counter === '尺') unit = 'じゃく';
    else if (counter === '羽') unit = 'ば';
  } else if (ones === 4 && (counter === '分' || counter === '泊')) unit = POPPED[first] + unit.slice(1);
  return said + unit;
}

/** 何本, 何百年: how many is counted like a three and asked with なん. */
export function countMany(n: number, counter: string | null): string {
  if (n === 3 && counter && /^[日羽]/.test(counter)) return `なん${COUNTERS[counter[0]]}${counter.length > 1 ? 'かん' : ''}`;
  return countKana(n, counter).replace(/^さん/, 'なん');
}
