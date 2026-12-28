// Two made-up towns for the demo, the sandbox and the screenshots.
// Kazamine (風峰町) and Maple Hollow do not exist; their pictures are paper cuts,
// and the names on the cards are pen names.

import type { SceneId } from '@/components/art/scenes';
import type { ReadingEntry } from '@/lib/reading-book';
import type { Voice } from '@/lib/types';

export type SampleCard = {
  letter: string;
  text: string;
  /** Left out on the cards that say the lesson's name: that reading is what the visitor teaches. */
  yomi?: string;
  penName: string;
  scene: SceneId;
};

export type SampleDeck = {
  key: 'kazamine' | 'maple-hollow';
  lang: 'ja' | 'en';
  title: string;
  place: string;
  voice: Voice;
  readings: ReadingEntry[];
  /** The word the guided demo teaches: missing from `readings` until the visitor fixes it. */
  lesson: ReadingEntry & { heardAs: string };
  cards: SampleCard[];
};

export const KAZAMINE: SampleDeck = {
  key: 'kazamine',
  lang: 'ja',
  title: '風峰町のかるた',
  place: '風峰町',
  voice: 'aoi',
  readings: [
    { surface: '風峰', reading: 'かざみね' },
    { surface: '鷺ノ森', reading: 'さぎのもり' },
  ],
  lesson: { surface: '水上', reading: 'みなかみ', heardAs: 'すいじょう' },
  cards: [
    { letter: 'み', text: '水上の 橋をわたれば 学校だ', penName: 'めい', scene: 'bridge-school' },
    { letter: 'か', text: '風峰の 丘でまわるよ 風車', yomi: 'かざみねの おかでまわるよ かざぐるま', penName: 'りく', scene: 'pinwheels' },
    { letter: 'さ', text: '鷺ノ森 白いサギたち 朝ごはん', yomi: 'さぎのもり しろいさぎたち あさごはん', penName: 'あおい', scene: 'herons' },
    { letter: 'ま', text: '祭りの夜 ちょうちんゆれる 宮の坂', yomi: 'まつりのよ ちょうちんゆれる みやのさか', penName: 'ゆうと', scene: 'lanterns' },
    { letter: 'え', text: '駅前の パンのにおいで めをさます', yomi: 'えきまえの ぱんのにおいで めをさます', penName: 'こはる', scene: 'station-bakery' },
    { letter: 'あ', text: 'あゆ跳ねる 水上川の 夏の朝', penName: 'そうた', scene: 'ayu' },
    { letter: 'ゆ', text: '雪の日は 水上山が まっしろだ', penName: 'ひなた', scene: 'snow-mountain' },
    { letter: 'た', text: '田んぼみち かえるのこえが ついてくる', yomi: 'たんぼみち かえるのこえが ついてくる', penName: 'れん', scene: 'paddies' },
    { letter: 'ふ', text: 'ふるい井戸 いまもつめたい 寺の水', yomi: 'ふるいいど いまもつめたい てらのみず', penName: 'つむぎ', scene: 'temple-well' },
  ],
};

export const MAPLE_HOLLOW: SampleDeck = {
  key: 'maple-hollow',
  lang: 'en',
  title: 'The Maple Hollow Deck',
  place: 'Maple Hollow',
  voice: 'martha',
  readings: [{ surface: 'Cairo', reading: 'Kay ro' }],
  lesson: { surface: 'Houston', reading: 'How stun', heardAs: 'HYOO-stuhn' },
  cards: [
    { letter: 'H', text: 'Houston Street at dawn / the bakery’s lights come on / warm bread on the air', penName: 'Mia', scene: 'dawn-street' },
    { letter: 'B', text: 'Bells at twelve o’clock / from the old brick hall they ring / over Houston Street', penName: 'Leo', scene: 'bell-hall' },
    { letter: 'C', text: 'Cairo Road runs through / the red covered bridge in spring / ducks below the boards', penName: 'Ava', scene: 'covered-bridge' },
    { letter: 'M', text: 'Maple leaves come down / on the stalls of Market Day / like a slow red rain', penName: 'Noah', scene: 'maple-market' },
    { letter: 'W', text: 'Willows lean so low / they drink from the creek all day / we wade in their shade', penName: 'Ivy', scene: 'willows' },
    { letter: 'F', text: 'Fair week on the green / pie, prize pigs and a big wheel / turning in the dusk', penName: 'Sam', scene: 'fair' },
  ],
};

export const SAMPLE_DECKS = { kazamine: KAZAMINE, 'maple-hollow': MAPLE_HOLLOW } as const;

/** The town whose cards fill a sandbox deck of this language. */
export const sampleFor = (lang: 'ja' | 'en'): SampleDeck => (lang === 'ja' ? KAZAMINE : MAPLE_HOLLOW);

/**
 * The paper-cut picture for a card in a sandbox deck: the sample card with the same letter and
 * words. Anything the visitor writes themselves gets no picture until they add a photo.
 */
export function sampleSceneFor(lang: 'ja' | 'en', letter: string, text: string): SceneId | null {
  const deck = lang === 'ja' ? KAZAMINE : MAPLE_HOLLOW;
  return deck.cards.find((c) => c.letter === letter && c.text === text)?.scene ?? null;
}
