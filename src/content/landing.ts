// Words for the landing page. Facts about karuta carry their source in SOURCES below.

import type { UiLang } from '@/lib/i18n/lang';

export const SOURCES = {
  jomo: {
    url: 'https://www.pref.gunma.jp/page/3793.html',
    title: { en: 'Gunma Prefecture: Jomo Karuta (in Japanese)', ja: '群馬県「上毛かるた」' },
  },
  harunobu: {
    url: 'https://www.artic.edu/artworks/90463',
    title: {
      en: 'Suzuki Harunobu, Young Women Playing Poem Cards, c. 1766/67. The Art Institute of Chicago, Clarence Buckingham Collection. Public domain (CC0).',
      ja: '鈴木春信の錦絵、1766〜67年ごろ（英題 Young Women Playing Poem Cards）。シカゴ美術館 クラレンス・バッキンガム・コレクション。パブリックドメイン（CC0）。',
    },
  },
  hamaoka: {
    url: 'https://www.pref.shizuoka.jp/_res/projects/default_project/_page_/001/040/547/r7hamaokakita-nakayoshi.pdf',
    title: {
      en: 'Shizuoka Prefecture: a class report from Hamaoka-kita Elementary School, Omaezaki (in Japanese)',
      ja: '静岡県 御前崎市立浜岡北小学校の実践報告「御前崎かるたを作ろう」',
    },
  },
} as const;

/** Where the rest of the project lives. A link shows at the foot of the front page once its address is filled in. */
export const PROJECT: { code?: string; film?: string; story?: string } = {
  code: 'https://github.com/HIDETOHIRANUMA/karuta-town',
  film: 'https://youtu.be/OhLTZ6Q8eYI',
  story:
    'https://builder.aws.com/content/3O8FK01ChKPWgwalz2l918kb03j/karuta-town-every-town-has-words-only-it-knows-how-to-say',
};

type Copy = {
  eyebrow: string;
  h1: string;
  lede: string;
  ctaDemo: string;
  ctaStart: string;
  ctaSandbox: string;
  demoTitle: string;
  demoLede: string;
  demoSteps: string[];
  demoTabs: { ja: string; en: string };
  demoReset: string;
  karutaTitle: string;
  karutaSteps: { title: string; body: string }[];
  historyTitle: string;
  printAlt: string;
  printNote: string;
  history: string;
  historyAfter: string;
  howTitle: string;
  how: { title: string; body: string }[];
  classTitle: string;
  classLede: string;
  classItems: { title: string; body: string }[];
  classQuoteLead: string;
  classQuote: string;
  classQuoteBy: string;
  classPlan: string;
  techTitle: string;
  techLede: string;
  tech: { name: string; body: string }[];
  footerNote: string;
  sourcesTitle: string;
  code: string;
  film: string;
  story: string;
};

const en: Copy = {
  eyebrow: 'A card game a town writes together',
  h1: 'Every town has words only it knows how to say.',
  lede:
    'Karuta Town helps a class, a club or a whole town write its own karuta, the Japanese card game, with one letter per person. A voice reads the cards aloud. When it says a local name wrong, the town teaches it once, and every card follows.',
  ctaDemo: 'Hear it get one wrong',
  ctaStart: 'Start a deck',
  ctaSandbox: 'Open a sandbox deck',
  demoTitle: 'Hear it get one wrong',
  demoLede: 'A card from Kazamine, a town we made up. Its river is the Minakami, but a reader voice has never been there.',
  demoSteps: [
    'Press play. Listen to the first word.',
    'Tap the word it got wrong.',
    'Type how the town says it, and teach the town.',
  ],
  demoTabs: { ja: 'Japanese card', en: 'English card' },
  demoReset: 'Start over',
  karutaTitle: 'Karuta, in thirty seconds',
  karutaSteps: [
    { title: 'A reader reads a card aloud', body: 'Each reading card is a short verse. Its first sound is the key.' },
    { title: 'Everyone listens for the first sound', body: 'Picture cards lie face up on the floor, each marked with one letter.' },
    { title: 'The fastest hand takes the card', body: 'Whoever touches the matching picture card first keeps it. Most cards wins.' },
  ],
  historyTitle: 'Towns have written their own karuta for a long time',
  printAlt: 'A woodblock print of three young women in kimono leaning over a mat covered in small cards, reaching for them, with the card box beside them.',
  printNote: 'The race for the cards, more than 250 years ago.',
  history:
    'In December 1947, two years after the war, Urano Masahiko of Gunma wanted to give children growing up in those dark times something “bright, fun and hopeful”. Topics for a karuta about home were gathered from the public, and eighteen editors turned them into the reading cards.',
  historyAfter: 'Karuta Town gives any class or town the same project, without the paper chase.',
  howTitle: 'How a deck gets made',
  how: [
    { title: 'Claim a letter', body: 'The board is laid out like the kana chart on a classroom wall. Each letter can have one author: the database makes sure of it.' },
    { title: 'Write it, hear it, fix it', body: 'A rhythm meter counts the 5-7-5 beat. Press play to hear the reader, and tap any word it says wrong.' },
    { title: 'Print it, play it', body: 'Print A4 sheets with furigana from the town’s reading book, or open Play night: the voice shuffles the deck and reads every card.' },
  ],
  classTitle: 'Made for a classroom',
  classLede: 'Nine children at a primary school in Shizuoka spent twenty class hours making a karuta of their district. Their teacher wrote down what was hard.',
  classItems: [
    { title: 'Seat cards, not emails', body: 'Each child joins by scanning a code card. No student email, no password to remember.' },
    { title: 'The teacher approves', body: 'Nothing is printed or shared until the deck’s owner approves the card and its photo.' },
    { title: 'Photos stay safe', body: 'Location data is removed on the device. Until the teacher approves a photo, only its author and the teacher can see it.' },
    { title: 'One letter, one author', body: 'Two children can’t take the same letter, and the open letters are always in view.' },
  ],
  classQuoteLead: 'From the teacher’s report:',
  classQuote: '“Saving and printing the photos the children took was hard work.”',
  classQuoteBy: 'Hamaoka-kita Elementary School, Omaezaki, Shizuoka',
  classPlan: 'A plan for teachers, to follow or to print. It is a deck too.',
  techTitle: 'Under the hood',
  techLede: 'One app on AWS Amplify: the pages, the database, the sign-in and the voice. There is no voice service behind it.',
  tech: [
    { name: 'The voice', body: 'A small open speech model, Kitten TTS 2, runs inside the app’s own server function. It reports how long it gave every sound, which is what lights up each word and lets you tap it.' },
    { name: 'The reading book', body: 'It lives in Postgres and comes before any dictionary. A clip is named after the sounds in it, so teaching one name voices again only the cards that say it.' },
    { name: 'The rules', body: '“One letter, one author” and “only the teacher approves” are kept by the database, with row-level security, and not by the page.' },
    { name: 'The photos', body: 'Made small on the device, kept in the same database, and shown only through links that expire.' },
  ],
  footerNote: 'Kazamine and Maple Hollow are made-up towns. Their pictures are paper cuts.',
  sourcesTitle: 'Sources',
  code: 'Source code (MIT)',
  film: 'Demo film',
  story: 'How it was built',
};

const ja: Copy = {
  eyebrow: '町のみんなで書く、町のかるた',
  // (A line may end after いちばん, never inside 町の人, 上手 or 1人1文字ずつ.)
  h1: '町の名前は、町の\u2060人がいちばん\u200b上\u2060手に読める。',
  lede:
    'Karuta Town（まちのかるた）は、学級や町のみんなで、1人\u20601文\u2060字ずつ町のかるたを作るアプリです。札は声が読み上げます。地名を読みまちがえたら、町の人が一度教えるだけで、すべての札がその読み方になります。',
  ctaDemo: '読みまちがいを聞いてみる',
  ctaStart: 'かるたを作る',
  ctaSandbox: 'お試しのかるたを開く',
  demoTitle: '読みまちがいを聞いてみる',
  demoLede: '架空の町「風峰町」の札です。町を流れるのは水上川（みなかみがわ）。でも、読み上げの声はこの町に来たことがありません。',
  demoSteps: ['再生して、最初のことばを聞きます。', '読みまちがえたことばをタップします。', '町での読み方を入れて、町に教えます。'],
  demoTabs: { ja: '日本語の札', en: '英語の札' },
  demoReset: '最初から',
  karutaTitle: '30秒でわかる、かるた',
  karutaSteps: [
    { title: '読み手が読み札を読む', body: '読み札は短い句。いちばん大事なのは、最初の音です。' },
    { title: 'みんなが最初の音を聞く', body: '床には絵札が並んでいます。絵札には1文字ずつ印があります。' },
    { title: 'いちばん早い手が取る', body: '同じ文字の絵札に最初にさわった人のもの。多く取った人の勝ちです。' },
  ],
  historyTitle: '町のかるたは、ずっと町の人が作ってきた',
  printAlt: '着物の娘たち3人が、小さな札を並べた敷物に身を乗り出し、札に手をのばしている錦絵。そばに札の箱がある。',
  printNote: '札を取り合う遊びは、250年以上前の絵にも描かれています。',
  history:
    '1947年12月、戦争が終わって2年後の群馬で、浦野匡彦は、暗くすさんだ世の中で育つ子どもたちに「明るく楽しく、そして希望のもてるもの」を与えたいと考えました。郷土かるたの題材は公募で集められ、18人の編纂委員が読み札にまとめました。',
  historyAfter: 'Karuta Town は、同じことを、紙のやりとりなしで、どの学級や町でもできるようにします。',
  howTitle: 'かるたができるまで',
  how: [
    { title: '文字を選ぶ', body: '取り合い表は、教室のあいうえお表と同じ並び。1文字に作者は1人。データベースがそれを守ります。' },
    { title: '書いて、聞いて、直す', body: 'リズムの目盛りが5・7・5を数えます。再生して、読みまちがえたことばをタップするだけ。' },
    { title: '印刷して、遊ぶ', body: '町の読み方帳のふりがな入りでA4に印刷。「かるた大会」では、声が札をまぜて全部読み上げます。' },
  ],
  classTitle: '教室で使えるように',
  classLede: '静岡県のある小学校で、9人の子どもたちが20時間をかけて地区のかるたを作りました。先生は、大変だったことを書き残しています。',
  classItems: [
    { title: 'メールではなく席カード', body: '子どもはコードのカードを読むだけで参加できます。子どものメールも、覚えるパスワードもいりません。' },
    { title: '先生が承認', body: '札も写真も、かるたを作った人が承認するまで印刷にも公開にも出ません。' },
    { title: '写真を安全に', body: '撮影場所の情報は端末の中で消します。先生が承認するまで、写真を見られるのは撮った子と先生だけです。' },
    { title: '1文字に、ひとり', body: '同じ文字を2人が取ることはできません。あいている文字はいつも見えています。' },
  ],
  classQuoteLead: '先生の報告書より：',
  classQuote: '「児童が撮影した写真を保存したり、印刷したりすることが大変だった」',
  classQuoteBy: '静岡県 御前崎市立浜岡北小学校',
  classPlan: '先生のための計画例。印刷もできます。この計画も、かるたになっています。',
  techTitle: 'しくみ',
  techLede: 'ページもデータベースもログインも声も、AWS Amplify の上の1つのアプリです。外の音声サービスは使っていません。',
  tech: [
    { name: '声', body: '公開されている小さな音声モデル（Kitten TTS 2）を、アプリのサーバーの中で動かしています。どの音を何秒で読んだかがわかるので、読んでいることばが光り、タップで直せます。' },
    { name: '町の読み方帳', body: 'Postgres にあり、どの辞書よりも先に使います。声は、中の音を名前にして保存します。読み方を1つ教えると、そのことばを含む札だけを読み直します。' },
    { name: 'きまり', body: '「1文字に作者は1人」「承認は先生だけ」は、画面ではなくデータベース（行単位のアクセス制御）が守ります。' },
    { name: '写真', body: '端末の中で小さくしてから、同じデータベースにしまいます。期限つきのリンクでだけ見られます。' },
  ],
  footerNote: '風峰町と Maple Hollow は架空の町です。絵は切り絵ふうに描いたものです。',
  sourcesTitle: '出典',
  code: 'ソースコード（MIT）',
  film: '紹介の動画',
  story: '作ったときの話',
};

export const LANDING: Record<UiLang, Copy> = { en, ja };
