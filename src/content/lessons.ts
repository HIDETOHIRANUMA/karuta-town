// The lesson plan for teachers. It is a deck too: six cards, one for each step, whose letters
// spell KARUTA (in Japanese まちのかるた, the app's name there). The order is the one nine children
// in Omaezaki took; what was hard for them is from their teacher's report (SOURCES.hamaoka).

import type { PlanSceneId } from '@/components/art/plan-scenes';
import type { UiLang } from '@/lib/i18n/lang';
import type { MessageKey } from '@/lib/i18n/messages';
import type { Voice } from '@/lib/types';

/** The step's picture; also its name in the file of voiced clips. */
export type LessonStep = {
  scene: PlanSceneId;
  letter: string;
  verse: string;
  yomi?: string;
  when: string;
  title: string;
  body: string;
  /** Where it happens in the app: names of its pages and buttons, in order. */
  inApp: MessageKey[];
  note?: string;
};

type Plan = {
  pageTitle: string;
  description: string;
  kicker: string;
  title: string;
  lede: string;
  honest: string;
  source: string;
  print: string;
  inApp: string;
  steps: LessonStep[];
  beforeTitle: string;
  before: { title: string; body: string }[];
  arguedTitle: string;
  argued: string;
  hardTitle: string;
  hardLede: string;
  hardThere: string;
  hardHere: string;
  hard: { there: string; here: string }[];
  closing: string;
};

export const PLAN_VOICE: Record<UiLang, Voice> = { en: 'martha', ja: 'aoi' };

export const LESSONS: Record<UiLang, Plan> = {
  en: {
    pageTitle: 'A class deck in eight lessons',
    description: 'A lesson plan for writing your own karuta with a class: play one, ask at home, walk the district, write, teach the voice, fill the gaps, print and play.',
    kicker: 'For teachers',
    title: 'A class deck in eight lessons',
    lede: 'The plan is a deck itself. Six cards, one for each step, and the app’s own voice reads them to you. Press play on any of them.',
    honest:
      'This plan keeps the order nine children in grades 3 to 6 took at a primary school in Omaezaki, Japan: play, go and look, write, fill the gaps, play with the younger ones. They had twenty class hours. No class has tried this shorter plan yet, so bend it to fit yours.',
    source: 'Their teacher’s report (in Japanese)',
    print: 'Print this plan',
    inApp: 'In the app',
    steps: [
      {
        scene: 'play-first',
        letter: 'K',
        verse: 'Kick off with a game / the voice calls, the hands come down / one name comes out wrong',
        when: 'Lesson 1',
        title: 'Play one first',
        body: 'Print a sandbox deck, one set of six cards for every four children, and let the app read. The quickest hand wins the picture. The voice gets Houston Street wrong: this town says HOW-stun. Teach it, and play again.',
        inApp: ['sandbox.title', 'deck.print', 'deck.play', 'fix.teach'],
      },
      {
        scene: 'ask-at-home',
        letter: 'A',
        verse: 'Ask at home tonight / which words here only we know / how to say out loud',
        when: 'Lesson 2',
        title: 'Ask what only we know',
        body: 'Which names here do strangers get wrong? Which shop, which wind, which food does everybody know? Fill the blackboard, then every child claims a letter. For homework, ask a grandparent or an older neighbour how the names are said.',
        inApp: ['deck.new', 'deck.seats'],
      },
      {
        scene: 'round-the-district',
        letter: 'R',
        verse: 'Round the bend we go / one photo for each letter / and nobody’s face',
        when: 'Lessons 3 and 4',
        title: 'Round the district',
        body: 'Agree the route and take a second adult. Then one good photo for each letter: no faces, no car plates. Keep a spare day: in Omaezaki rain put the walk off, and they had to watch the heat.',
        inApp: [],
        note: 'Nothing on the way. A photo goes onto its card later, and loses its location before it leaves the tablet.',
      },
      {
        scene: 'use-your-ears',
        letter: 'U',
        verse: 'Use your ears and count / five and seven and then five / teach the voice your street',
        when: 'Lessons 5 and 6',
        title: 'Use your ears',
        body: 'The photo goes on the card, then three short lines: five beats, seven, five. A child who is stuck needs only a word or two that fit the photo. Press play. Does the voice say the name the way your town does? If not, tap it and type how it sounds.',
        inApp: ['card.text', 'photo.add', 'fix.teach'],
      },
      {
        scene: 'open-letters',
        letter: 'T',
        verse: 'Two letters still blank / who remembers the old mill / ask the baker, quick',
        when: 'Lesson 7',
        title: 'Track down the open letters',
        body: 'Expect X and Q to be left. The board shows who has which letter and what is still open, and the keen ones take those in pairs. You read every card before it counts, and approve it and its photo.',
        inApp: ['deck.board', 'deck.review'],
      },
      {
        scene: 'all-play',
        letter: 'A',
        verse: 'All the cards are cut / the little ones shuffle close / ready? On your marks',
        when: 'Lesson 8',
        title: 'All play',
        body: 'Print on thick paper, nine cards to a sheet, and cut. Then invite the younger class. The app shuffles, reads and keeps the score, and goes on if the Wi-\u2060Fi doesn’t.',
        inApp: ['deck.print', 'deck.play', 'play.prepare'],
      },
    ],
    beforeTitle: 'Before the first lesson',
    before: [
      { title: 'One account, yours', body: 'Children join by scanning a seat card. No email, no password, and a nickname will do.' },
      { title: 'Two addresses', body: 'If the school filters the web, ask for karuta-town.amplify.app and karuta-town.backend.amplify.app to be let through.' },
      { title: 'One tablet for two', body: 'A big screen and a speaker help in the first and the last lesson. The rest is paper, scissors and shoes.' },
      { title: 'A word to the families', body: 'Say what the photos show. Nobody outside sees the deck unless you turn on its listening page. Deleting it deletes every card, photo and seat, and the voice’s recordings go about 60 days later.' },
    ],
    arguedTitle: 'Two families say the same name differently?',
    argued: 'That is the best lesson of the eight. Let both of them explain, then let the class decide what the voice should say.',
    hardTitle: 'What was hard for a real school',
    hardLede: 'From the teacher’s report in Omaezaki, and who does that work here.',
    hardThere: 'In Omaezaki',
    hardHere: 'In Karuta Town',
    hard: [
      { there: 'Keeping the children safe while they took their photos.', here: 'Still yours. The app stays at school: on the walk a camera is enough.' },
      { there: 'Saving and printing the photos the children took.', here: 'A photo goes from the tablet onto its card, and from there onto the print sheet.' },
      { there: 'Some children wanted to make every card alone, others wanted to share.', here: 'One letter has one author, and you choose how many letters a child may hold.' },
      { there: 'Going out again for the photos that were missing.', here: 'The board shows from the first day which letters are still open.' },
    ],
    closing: 'Start with lesson 1. It takes one tap.',
  },
  ja: {
    pageTitle: '8時間で作る、町のかるた',
    description: '学級で町のかるたを作る授業の計画例。遊ぶ、聞く、歩く、書いて声に教える、あいている文字をうめる、印刷して大会を開く、の6枚の札になっています。',
    kicker: '先生へ',
    title: '8時間で作る、町のかるた',
    lede: 'この計画も、かるたになっています。手順ごとに1枚、ぜんぶで6枚。アプリの声が読み上げます。どの札でも、再生を押してみてください。',
    honest:
      'この計画の順番は、静岡県御前崎市の小学校で、3年生から6年生の9人がかるたを作ったときと同じです。遊ぶ、探しに行く、作る、足りない札をうめる、下級生と遊ぶ。その授業は20時間でした。この短い計画を試した学級は、まだありません。学級に合わせて変えてください。',
    source: 'その授業の実践報告（静岡県のサイト）',
    print: 'この計画を印刷する',
    inApp: 'アプリでは',
    steps: [
      {
        scene: 'play-first',
        letter: 'ま',
        verse: 'まず遊ぶ 見本の札を 取り合って',
        yomi: 'まずあそぶ みほんのふだを とりあって',
        when: '1時間目',
        title: 'まず、遊ぶ',
        body: 'お試しのかるたを、4人に1組（9枚）ずつ印刷します。読むのはアプリ、取るのは子どもたち。声は「水上」を読みまちがえます。この町では「みなかみ」。声に教えて、もう一度遊びます。',
        inApp: ['sandbox.title', 'deck.print', 'deck.play', 'fix.teach'],
      },
      {
        scene: 'ask-at-home',
        letter: 'ち',
        verse: '町内の 人しか知らぬ ことを聞く',
        yomi: 'ちょうないの ひとしかしらぬ ことをきく',
        when: '2時間目',
        title: '町の人だけが知っていること',
        body: 'よその人が読みまちがえる名前は？　みんなが知っている店、食べもの、風は？　黒板いっぱいに集めたら、1人1文字ずつ選びます。宿題は、地名の読み方を家の人に聞くこと。',
        inApp: ['deck.new', 'deck.seats'],
      },
      {
        scene: 'round-the-district',
        letter: 'の',
        verse: '野も道も カメラを持って 歩く日だ',
        yomi: 'のもみちも かめらをもって あるくひだ',
        when: '3・4時間目',
        title: '歩いて、撮る',
        body: '道順と、付き添いの大人を先に決めます。1文字に1枚、いい写真を撮ります。人の顔と表札は入れません。予備の日も決めておきます。御前崎では雨で延び、暑さにも気をつけました。',
        inApp: [],
        note: '出かけるときは使いません。写真はあとで札に入れます。撮影場所の情報は、端末の中で消えます。',
      },
      {
        scene: 'use-your-ears',
        letter: 'か',
        verse: '書いたなら 耳でたしかめ 教えよう',
        yomi: 'かいたなら みみでたしかめ おしえよう',
        when: '5・6時間目',
        title: '書いて、聞いて、教える',
        body: '写真を札に入れて、5・7・5で書きます。言葉が出ない子には、写真に合う言葉を1つ2つ、例に出します。書けたら再生します。町の読み方とちがっていたら、その言葉をタップして教えます。',
        inApp: ['card.text', 'photo.add', 'fix.teach'],
      },
      {
        scene: 'open-letters',
        letter: 'る',
        verse: '留守の文字 みんなで探す 町の中',
        yomi: 'るすのもじ みんなでさがす まちのなか',
        when: '7時間目',
        title: 'あいている文字を探す',
        body: '残りやすいのは「ぬ」や「る」。だれがどの文字か、どれがあいているかは、表でわかります。早く終わった子が2人組で引き受けます。先生は、札を全部読んで、写真といっしょに承認します。',
        inApp: ['deck.board', 'deck.review'],
      },
      {
        scene: 'all-play',
        letter: 'た',
        verse: '束ねたら 一年生と 大勝負',
        yomi: 'たばねたら いちねんせいと おおしょうぶ',
        when: '8時間目',
        title: 'みんなで大会',
        body: '厚い紙に、A4に9枚ずつ印刷して、切ります。できたら下級生を招きましょう。札をまぜて読み、点を数えるのはアプリの仕事です。途中で通信が切れても、最後まで続けられます。',
        inApp: ['deck.print', 'deck.play', 'play.prepare'],
      },
    ],
    beforeTitle: '1時間目の前に',
    before: [
      { title: 'アカウントは先生の1つだけ', body: '子どもは席カードを読み取って入ります。メールもパスワードもいりません。名前はニックネームで十分です。' },
      { title: '通信の許可は2か所', body: '学校のネットワークにフィルタがあるときは、karuta-town.amplify.app と karuta-town.backend.amplify.app を通してもらいます。' },
      { title: '端末は2人に1台', body: '1時間目と8時間目には、大きな画面とスピーカーがあると便利です。あとは紙とはさみと、歩きやすい靴。' },
      { title: '家庭へのひとこと', body: '写真に何を写すかを伝えておきます。先生が「聞くページ」を公開にしないかぎり、外からは見えません。かるたを消せば、札も写真も席も消えます。読み上げの音声は、約60日で消えます。' },
    ],
    arguedTitle: '家によって、読み方がちがったら？',
    argued: 'それが、8時間でいちばんいい授業になります。それぞれの話を聞いてから、声にどう読ませるかを学級で決めてください。',
    hardTitle: '実際の授業で大変だったこと',
    hardLede: '御前崎の先生の報告書と、このアプリでの進め方です。',
    hardThere: '御前崎では',
    hardHere: 'Karuta Town では',
    hard: [
      { there: '写真を撮るときに、事故にあわないようにすること。', here: 'これは先生にお願いします。アプリは学校で使い、外ではカメラだけです。' },
      { there: '子どもが撮った写真を保存したり、印刷したりすること。', here: '写真は端末から札に入り、そのまま印刷の紙にのります。' },
      { there: '一人で全部作りたい子と、分担したい子がいたこと。', here: '1文字に作者は1人。1人が何枚まで持てるかは、先生が決めます。' },
      { there: '足りない写真を、数回に分けて撮りに出かけたこと。', here: 'あいている文字は、最初の日から表に見えています。' },
    ],
    closing: 'まず1時間目から。タップひとつで始まります。',
  },
};
