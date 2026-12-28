import { describe, expect, it } from 'vitest';
import type { ReadingEntry } from '../../reading-book';
import { japaneseSpeech } from '../japanese';
import { countKana, countMany, numberValue } from '../japanese-numbers';
import { kanaSounds, letterNames, spokenKana, spokenWord } from '../kana-sounds';
import { Splitter } from '../splitter';
import { WordFile } from '../word-file';

const tools = { splitter: new Splitter(), words: new WordFile(Buffer.from('がき\nきた\nには\nわたれば\n朝ごはん\n')) };
const read = (text: string, book: ReadingEntry[] = [], yomi = '') => {
  const speech = japaneseSpeech(text, book, tools, yomi);
  return speech.words.map((w) => `${text.slice(w.start, w.end)}=${w.kana}${w.taught ? '*' : ''}${w.guess ? '?' : ''}`).join(' ');
};
const TOWN = [{ surface: '水上', reading: 'みなかみ' }];

describe('kana into sounds', () => {
  it('follows the voice model’s spelling', () => {
    expect(kanaSounds('がっこー')).toBe('ɡaʔkoː');
    expect(['さんぽ', 'さんか', 'しんちゃん', 'ほん'].map(kanaSounds)).toEqual(['sampo', 'saŋka', 'ɕiɲʨaɴ', 'hoɴ']);
  });
  it('draws out the vowels a reading only spells', () => {
    expect(['とうきょう', 'せんせい', 'おおの', 'みなかみ'].map(spokenKana)).toEqual(['とーきょー', 'せんせー', 'おーの', 'みなかみ']);
  });
  it('keeps two vowels apart where a new word starts between them', () => {
    expect([['仔牛', 'こうし'], ['立石', 'たていし'], ['里海', 'さとうみ'], ['思う', 'おもう']].map(([card, reading]) => spokenWord(card, reading))).toEqual(['こうし', 'たていし', 'さとうみ', 'おもう']);
    expect([['お父さん', 'おとうさん'], ['東京', 'とうきょう'], ['講師', 'こうし']].map(([card, reading]) => spokenWord(card, reading))).toEqual(['おとーさん', 'とーきょー', 'こーし']);
  });
  it('names the letters of an abbreviation', () => {
    expect(letterNames('JR')).toBe('じぇーあーる');
  });
});

describe('counting in Japanese', () => {
  it.each([
    ['1', '匹', 'いっぴき'], ['三', '匹', 'さんびき'], ['8', '本', 'はっぽん'], ['千', '本', 'せんぼん'], ['4', '分', 'よんぷん'], ['15', '分間', 'じゅうごふんかん'],
    ['4', '月', 'しがつ'], ['9', '時', 'くじ'], ['四', '時間', 'よじかん'], ['1', '人', 'ひとり'], ['14', '人', 'じゅうよにん'], ['20', '日', 'はつか'], ['2', '日間', 'ふつかかん'],
    ['1,947', '年', 'せんきゅうひゃくよんじゅうしちねん'], ['三百六十五', '日', 'さんびゃくろくじゅうごにち'], ['3万', '本', 'さんまんぼん'], ['十二', null, 'じゅうに'],
    ['三千', '本', 'さんぜんぼん'], ['一万', '発', 'いちまんぱつ'], ['百', '歩', 'ひゃっぽ'], ['19', '日', 'じゅうくにち'], ['0', '時', 'れいじ'], ['三', '尺', 'さんじゃく'], ['50', '周年', 'ごじゅっしゅうねん'],
  ])('%s%s is %s', (number, counter, kana) => {
    expect(countKana(numberValue(number)!, counter)).toBe(kana);
  });
  it.each([['何', '本', 'なんぼん'], ['何', '日', 'なんにち'], ['何', '日間', 'なんにちかん'], ['何百', '年', 'なんびゃくねん'], ['何千', '匹', 'なんぜんびき'], ['何', '羽', 'なんわ']])('%s%s is %s', (number, counter, kana) => {
    expect(countMany(numberValue(number)!, counter)).toBe(kana);
  });
});

describe('a Japanese card', () => {
  it('reads what the dictionary knows and rests between the lines', () => {
    const speech = japaneseSpeech('水上の 橋をわたれば 学校だ', [], tools);
    expect(speech.sounds).toBe('sɨiʥoː no, haɕi o βataɾeba, ɡaʔkoː da.');
    expect(speech.lineBreaks.map((at) => speech.sounds[at])).toEqual([',', ',']);
  });
  it('says a taught name everywhere, and the words around it still fit', () => {
    expect(read('水上の 橋', TOWN)).toBe('水上=みなかみ* の=の 橋=はし');
    // Alone 川 is かわ; after a name it is がわ.
    expect(read('あゆ跳ねる 水上川の 夏の朝', TOWN)).toBe('あゆ=あゆ 跳ねる=はねる 水上=みなかみ* 川=がわ の=の 夏=なつ の=の 朝=あさ');
  });
  it('follows the reading the author wrote, and the town’s book before that', () => {
    expect(read('祭りの夜 宮の坂', [], 'まつりのよ みやのさか')).toContain('夜=よ ');
    expect(read('水上山が 光る', [], 'みなかみやまが ひかる')).toBe('水上山=みなかみやま が=が 光る=ひかる');
    expect(read('水上の 橋', TOWN, 'すいじょうの はし')).toContain('水上=みなかみ*');
  });
  it('marks a name no dictionary has as a guess, until it is taught or spelled out', () => {
    expect(read('風峰の 丘')).toBe('風峰=かぜほう? の=の 丘=おか');
    expect(read('風峰の 丘', [{ surface: '風峰', reading: 'かざみね' }])).toBe('風峰=かざみね* の=の 丘=おか');
    expect(read('風峰の 丘', [], 'かざみねの おか')).toBe('風峰=かざみね の=の 丘=おか');
  });
  it('says a short form by its letters, unless everybody says it as a word', () => {
    expect(read('PTAの バザー')).toMatch(/^PTA=ぴーてぃーえー/);
    expect(read('Wi-Fiが とどく')).toMatch(/^Wi-Fi=わいふぁい /);
  });
  it('keeps a name written in hiragana whole, and the words after it', () => {
    expect(read('かざみねの橋')).toBe('かざみね=かざみね の=の 橋=はし');
    expect(read('はしれ みなかみの川')).toMatch(/の=の 川=かわ$/);
  });
  it('knows the words local cards are made of', () => {
    expect(read('田んぼ道')).toBe('田んぼ=たんぼ 道=みち');
    expect(read('畑の土を')).toBe('畑=はたけ の=の 土=つち を=を');
    expect(read('大いちょう 一番星')).toBe('大=おお いちょう=いちょう 一番星=いちばんぼし');
    expect(read('猫が3匹')).toBe('猫=ねこ が=が 3匹=さんびき');
    expect(read('五七五')).toBe('五七五=ごしちご');
  });
  it.each([
    ['りんご狩り', 'りんごがり'], ['冬日和', 'ふゆびより'], ['夕焼け空', 'ゆうやけぞら'], ['岩風呂', 'いわぶろ'], ['勇み太鼓', 'いさみだいこ'], ['流れる雲', 'ながれるくも'], ['町の桜', 'まちのさくら'],
    ['大岩', 'おおいわ'], ['むかで山', 'むかでやま'], ['竜神池', 'りゅうじんいけ'], ['日曜市', 'にちよういち'], ['静岡市', 'しずおかし'], ['米作り', 'こめづくり'], ['お茶の香', 'おちゃのか'],
    ['夜が明ける', 'よがあける'], ['夜がこわい', 'よるがこわい'], ['千羽鶴と三羽', 'せんばづるとさんば'], ['日本一の 富士山', 'にっぽんいちのふじさん'],
    ['小江戸だよ', 'こえどだよ'], ['秩父路', 'ちちぶじ'], ['馬籠宿', 'まごめじゅく'], ['土塀道', 'どべいみち'], ['自転車道', 'じてんしゃどう'], ['どんこ舟', 'どんこぶね'], ['赤瓦', 'あかがわら'], ['春の山', 'はるのやま'], ['野沢菜', 'のざわな'],
    ['舟下り', 'ふなくだり'], ['夜祭り', 'よまつり'], ['夜九時', 'よるくじ'], ['梅三千本', 'うめさんぜんぼん'], ['何百年', 'なんびゃくねん'], ['九月一日', 'くがつついたち'], ['吉野ヶ里', 'よしのがり'], ['海の幸', 'うみのさち'],
    ['佐渡の金山', 'さどのきんざん'], ['神田祭', 'かんだまつり'], ['文化祭', 'ぶんかさい'], ['犬山城', 'いぬやまじょう'], ['大通り', 'おおどおり'], ['何だろう', 'なんだろう'], ['何が', 'なにが'],
  ])('reads %s as %s', (text, kana) => {
    expect(japaneseSpeech(text, [], tools).words.map((w) => w.kana).join('')).toBe(kana);
  });
  it('lets the 5-7-5 choose between two readings', () => {
    expect(read('紅葉かな')).toMatch(/^紅葉=もみじ /);
    expect(read('紅葉の')).toBe('紅葉=こうよう の=の');
    expect(read('日本語で')).toMatch(/^日本=にほん 語=ご/);
    expect(read('紅葉かな', [{ surface: '紅葉', reading: 'こうよう' }])).toMatch(/^紅葉=こうよう\*/);
  });
  it('lines the reading on the card up with a name that has a ヶ in it', () => {
    expect(read('虹ヶ丘の 空', [], 'にじがおかの そら')).toBe('虹ヶ丘=にじがおか の=の 空=そら');
  });
  it('keeps the words of a card written in kana whole: は inside はは is no particle', () => {
    expect(read('ははのひに')).toBe('はは=はは の=の ひ=ひ に=に');
    expect(read('なのはなと おとうと')).toBe('なのはな=なのはな と=と おとうと=おとうと');
    expect(japaneseSpeech('ははは へいわ', [], tools).sounds).toContain('heːβa');
    expect(read('あさがおそい')).toMatch(/が=が おそい=おそい$/);
  });
  it('joins the endings of a word, never a particle to the word after it', () => {
    expect(read('春がきた 町には')).toBe('春=はる が=が きた=きた 町=まち には=には');
  });
  it('lengthens わ〜い and 行こう, and closes up わっしょい', () => {
    expect(japaneseSpeech('わ〜い 行こう わっしょい', [], tools).sounds).toBe('βaːi, ikoː, βaʔɕoi.');
  });
  it('keeps every word on its place in the card, taught or not', () => {
    const text = '「水上」の空は、青い！';
    for (const word of japaneseSpeech(text, TOWN, tools).words) expect(word.end).toBeGreaterThan(word.start);
    expect(read(text, TOWN)).toBe('水上=みなかみ* の=の 空=そら は=は 青い=あおい');
  });
});
