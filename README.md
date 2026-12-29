<p align="center">
  <img src="docs/images/landing.jpg" alt="Karuta Town: every town has words only it knows how to say" width="880">
</p>

# Karuta Town

**A class, a club or a whole town writes its own karuta card game, one letter per person, and
teaches the reading voice how to say its own place names.**

[Open the app](https://karuta-town.amplify.app) · [Watch the 3-minute demo](https://youtu.be/OhLTZ6Q8eYI) ·
[Read the build story](https://builder.aws.com/content/3O8FK01ChKPWgwalz2l918kb03j/karuta-town-every-town-has-words-only-it-knows-how-to-say)

Category: **Personal Expression** · Runs on AWS Amplify Gen 3's free Basic plan, and on nothing
else: no voice service, no storage bucket, no API key · MIT licence

**Two minutes are enough.** Open the app and tap *Open a sandbox deck*: no account, nothing to
install. Five short steps take you round the whole loop: hear the voice get Houston wrong, teach it,
take a letter of your own, approve your card, and let the voice read the deck.

---

## Karuta in thirty seconds

Karuta is a Japanese card game. A reader reads a short verse aloud, and players race to slap the
picture card that matches it. In the decks towns make, every card begins with a different sound, so
a deck walks through the whole kana syllabary or the alphabet. Karuta Town's decks have 44 cards in
Japanese (あ to わ, without を and ん) and 26 in English.

Towns in Japan write their own decks. In December 1947, two years after the war, the Jomo Karuta
deck appeared in Gunma: its verses were compiled by a committee of 18 from subjects sent in by the
public, to give children growing up in hard times something bright, and it is still sold and played
there ([Gunma Prefecture](https://www.pref.gunma.jp/page/3793.html)).
Karuta Town uses none of that deck's cards or art; it borrows only the idea that a place can write
its own game.

## The problem

In the 2025 school year, nine children in grades 3 to 6 at a primary school in Omaezaki, Shizuoka
spent 20 class hours making a karuta deck of their own school district. They visited the district's
historic sites with cameras, wrote 5-7-5 verses from their photos, checked an a-i-u-e-o chart for
the letters still missing, went out again to photograph them, and then played the deck with the
younger pupils. Among the things the teacher's report lists as hard or needing care
([report, in Japanese](https://www.pref.shizuoka.jp/_res/projects/default_project/_page_/001/040/547/r7hamaokakita-nakayoshi.pdf)):

> Saving and printing the photos the children took was hard. … Some children wanted to make every
> card themselves, and others wanted to share the work with friends … The photos could not be
> taken in one trip, so we went out several times.

Then the deck has to be *read*. A text-to-speech voice reads a town's own words the way a stranger
would: 水上 becomes *suijō* instead of *Minakami*, and Houston Street becomes *Hyoo-stun* instead of
*How-stun*. A town's karuta is made of exactly those words.

## What Karuta Town does

<p align="center">
  <img src="docs/images/board.jpg" alt="The claim board as one child sees it: 26 letters, 17 of them written, each with its author's name, and the child's own three outlined in red" width="880">
</p>

- **Every letter, one author.** The board shows each letter as open, claimed, written or approved,
  and refreshes every few seconds. If two people tap the same letter at once, the database lets
  exactly one of them have it, and the other is told straight away.
- **Write the card.** The verse, a syllable meter that counts the 5-7-5 rhythm (a hint, never a
  rule), the first sound checked against the letter, and a photo for the picture card.
- **Hear it, and teach it.** A voice reads the card with each word lit as it is spoken. When it
  gets a word wrong, tap that word, type how your town says it, and every card that uses the word is
  read that way from then on.
- **The letter catches the mistake.** The first rule of a letter deck is that a card begins with its
  letter. So when the voice opens the み card with す, the app says so before anyone has to notice.
- **The teacher approves.** Cards and photos wait for the deck's owner. Until then a photo is seen
  only by the person who took it and the owner.
- **Seat cards for children with no email.** One A4 sheet of cards, each with a name, a QR code
  and a code of its own. Scan, and you are in the deck as yourself. A lost card gets a new code.
- **Back to paper.** A4 sheets, nine cards a page, reading cards and picture cards, ready to cut.
- **Play night.** The phone becomes the reader: shuffle, read, show the picture, keep score. Every
  voice and approved photo is fetched first, so the game keeps going when the school Wi-Fi drops.
- **Share it.** A public listening page with only the approved cards, photos and voices.
- **A plan for eight lessons.** [One page for teachers](https://karuta-town.amplify.app/lessons), to
  follow or to print, in the order the nine children in Omaezaki took. It is a deck too: six cards that spell
  KARUTA, read by the app's own voice.
- **No mouse needed.** Teaching a word and running a whole play night work from the keyboard alone,
  page names and errors are announced to screen readers, and
  [axe](https://github.com/dequelabs/axe-core) finds no fault on any page, in either language.
- **Try it in one tap.** A sandbox deck in Japanese or English, with a short guide through the whole
  loop, that deletes itself after three days.

<p align="center">
  <a href="https://karuta-town.amplify.app/lessons"><img src="public/og-lessons-en.jpg" alt="A class deck in eight lessons: six paper-cut cards whose letters spell KARUTA" width="880"></a>
</p>

<table>
  <tr>
    <td width="50%"><img src="docs/images/fix.jpg" alt="The word Houston tapped: the voice read it HYOO-stuhn, and How stun is typed as the way this town says it"></td>
    <td width="50%"><img src="docs/images/play.jpg" alt="Play night: the reading card, the picture card and the score"></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/print.jpg" alt="Two A4 sheets, reading cards and picture cards, with the town's readings printed small under the words"></td>
    <td width="50%"><img src="docs/images/seats.jpg" alt="Seat cards with QR codes for children who have no email address"></td>
  </tr>
</table>

## The aha: the voice lives inside the app, so a town can teach it

The obvious way to read a card aloud is to call a voice service, and the obvious way to fix a name
is that service's list of pronunciations. Those lists are made for one app with its product names,
not for every town with its own: Amazon Polly, for one, keeps
[up to 100 per account in each Region](https://docs.aws.amazon.com/general/latest/gr/pol.html).
And the competition asks for an app that runs on Amplify's free tier. Karuta Town takes that
literally: how much can one Amplify app do with nothing else switched on?

It can carry its own voice. Two small open models by KittenML, 17 MB for English and 83 MB for
Japanese, run on the processor of the app's own server function, next to the dictionaries that turn
writing into sounds. That moves the interesting part, *how a word is said*, out of a service's
settings and into a table the town can edit.

<p align="center">
  <img src="docs/images/reading.jpg" alt="Who says how Houston is said? The town's reading book comes first, then the reading written on the card, then the dictionary, then a guess marked with dots. The voice tells the app when each sound starts, so every word lights up on time. Tap a word, type how your town says it, and it goes to line 1." width="880">
</p>

Four things fall out of that:

1. **A clip is named after its sounds.** The SHA-256 of the sounds, the voice and the pace is the
   clip's name. Teaching one word changes the sounds of exactly the cards that say it, so only those
   are voiced again, and two cards that sound the same share one clip
   ([`src/lib/server/voice.ts`](src/lib/server/voice.ts)).
2. **Word timing comes for free.** The model works out how long to hold every sound before it
   speaks. Added up per word, that lights each word while it is read, and it tells the app exactly
   which word a child tapped, even in Japanese, which is written without spaces.
3. **The game's own rules check the voice.** A card begins with its letter, so once it is voiced the
   app can catch *suijō* on the み card by itself
   ([`src/lib/card-check.ts`](src/lib/card-check.ts)). And a verse runs 5-7-5, so where a word has
   two readings (紅葉 is *kōyō* or *momiji*) the reader takes the one that fits the line
   ([`src/lib/reader/japanese.ts`](src/lib/reader/japanese.ts)).
4. **You teach it by writing the way you would tell a friend.** *How stun*, *KAY-roh*, みなかみ.
   For English the app reads your respelling the way a person would, in one piece or in many, with
   or without capitals ([`src/lib/reader/respelled.ts`](src/lib/reader/respelled.ts)), and shows it
   back in the same style, so the box starts with what the voice says now.

**How much does it get wrong?** Each reader was tested on 128 new cards, written without sight of its
rules, and every word was checked. In English 98 words in 100 came out right, in Japanese 97, and in
both three cards in four had no mistake at all. Three in five of the misses were names: Cairo in
Illinois, Versailles in Kentucky, Boise, 谷中, 四万十. The rules have since learned the ones everybody
agrees on; the rest are the town's to teach. With the reading written on the card, all but one of the
Japanese cards came out right, and that one was a bug, since mended. This counts sounds. The melody of
a word is left to the voice, and was not checked.

**And does teaching work?** In 1948, the year after the Gunma deck, the State University of Iowa
published a guide to Iowa's place names as the people who live there say them. Its
[second edition, of 1959](https://publications.iowa.gov/30011/1/UIPronunciationGuide.pdf), gives 387
different places, only the difficult ones, each with a spelling that shows how it is said. So a script
put every name on a card, entered the guide's spelling in the town's reading book exactly as it was
printed, misprints and all, and compared the sounds the voice is given, and where the stress falls,
with the guide's:

| | Untaught | Taught |
|---|---|---|
| The 193 names kept aside until the reader was finished, first try | 112 (58%) | 174 (90%) |
| All 387, after mending what the test showed | 212 (55%) | 366 (95%) |

Of the last 21, three are misprints and 17 come down to two letters that the guide uses in its own
way: it writes *BOD* for Bode, and *WUL* for the *wool* of Woolstock. (The guide's one odd sign, @ for
the *a* of *fat*, was entered as an *a*. The faint vowels beside the stress count as one, and so do
the vowels of *cot* and *caught*.)

## How it fits together

```mermaid
flowchart LR
  subgraph Device["Phone or classroom PC"]
    UI["Next.js pages"]
    IMG["Photo redrawn on a canvas<br/>(location data dropped)"]
    OWN["The device's own voice<br/>(only if ours is out)"]
  end
  subgraph Amplify["AWS Amplify Gen 3, Basic plan"]
    EDGE["Edge cache<br/>front pages, voice clips"]
    API["Data API and sign-in"]
    SSR["Server routes<br/>and the reader:<br/>dictionaries, two voice models"]
    PG[("Postgres 17<br/>cards, reading books,<br/>clips, photos<br/>row level security")]
  end
  GH["GitHub Actions<br/>checks, a daily visit"]

  UI -->|claims, cards, readings| API --> PG
  UI -->|clip audio| EDGE -->|first time only| SSR
  UI -->|voice a card| SSR -->|clips, photos| PG
  IMG --> SSR
  UI -.-> OWN
  GH -->|cleanup| SSR
```

- **The browser talks to the database directly**, through the Amplify Data API, as the signed-in
  user. Row level security decides what each person can read and write.
- **Server routes do only what a browser must not**: voicing cards, handing out photos, seat codes,
  invites, sandbox decks and cleanup.
- **Clips and photos live in Postgres.** A card's voice is about 50 KB and a photo at most 300 KB,
  so even a whole deck with a picture on every card is about 20 MB, and there is no bucket to
  secure. What is behind a clip's address never changes, so Amplify's edge keeps the sound after the
  first play. Hearing a card again costs one look-up, and no voicing.
- **No WebSockets and no cron inside the app**: the board polls every six seconds while someone is
  using it, and a GitHub Actions schedule calls the cleanup route once a day. Its log says how much
  of the voice's share of the month is used.
- **It stays inside the free plan's allowances**, because on Amplify's Basic plan an allowance that
  runs out pauses that part of the app until the next month
  ([pricing](https://aws.amazon.com/amplify/pricing/)). The front pages are static files, a deck
  nobody has touched for ten minutes stops polling until the next tap, play night and the print
  sheets never poll, and only a deliberate deploy builds.
- **The free database sleeps, so whoever writes rings first.** After five quiet minutes it goes to
  sleep, and it needs a few seconds to wake. A read is held until it is up. A write can be turned
  away with an empty 502, which a page can't tell from a lost connection. So the first write after a
  quiet spell sends a small read ahead ([`src/lib/doorbell.ts`](src/lib/doorbell.ts)). The server is
  asleep by then as well, so a page rings both at the same moment. The front page does so at the
  first sign of a visitor, a move of the mouse or a touch, and loading it alone wakes nothing
  ([`src/lib/client/wake.ts`](src/lib/client/wake.ts)).
- **When the voice has used its share, the game goes on.** Voicing may use half of the month's
  processor time. After that, or if the server is out of reach, the visitor's own device reads the
  cards, from the same reading book.

## What the database itself guarantees

The first four are rules in [`migrations/`](migrations/), tested on every push against Postgres 17
([`tests/rls/policies.test.ts`](tests/rls/policies.test.ts)). The last two need server code as well.

| Risk | What stops it |
|---|---|
| Two people take the same letter | `unique (deck_id, letter)` on `cards` |
| A writer takes more letters than the deck allows | `cards_guard` trigger, with an advisory lock per writer so two quick taps can't both pass the count |
| Someone outside a deck reads its cards or reading book | Row level security on every table, through two helpers in a `private` schema the Data API does not serve, which return only the caller's own decks |
| A writer approves their own card or photo | Column grants plus `cards_guard`: only the deck's owner changes approval, and an edit after approval, even of the printed name, sends the card back |
| A photo is seen before it is approved | The browser has no access to the photo table. The server hands out a link, signed and good for two hours at most, only to someone row level security lets see that card, and a waiting photo only to its author and the owner. When the owner shares the deck, its approved photos are open to anyone with the deck's link |
| A seat code is read out of the database, or guessed | Codes are stored as HMAC-SHA256 with a server-only key and compared in constant time. A code works only together with its seat's own random id, and tries are counted per address and day |

## Privacy and safety

- **Children need no email address.** A seat card signs a child in as a guest account that belongs
  to that one deck and is deleted with it.
- **Photos lose their location before they leave the device.** The browser redraws each photo on a
  canvas at up to 1,200 px, which drops EXIF and GPS data. The server then keeps only the parts of
  the JPEG that are the picture, so a hand-made request can't slip anything in either
  ([`src/lib/jpeg.ts`](src/lib/jpeg.ts)).
- **No child's card is sent to a voice company.** The voice is part of the app. The device's own
  voice, used when ours is out, is picked only if it really runs on the device.
- **Nothing is shared until the teacher says so.** Shared pages and print sheets show only approved
  cards and approved photos.
- **Only the publishable key reaches the browser.** The service role is a signature made in server
  routes; there are no AWS keys anywhere in the app, in its settings or in CI.
- **The app's AWS role can do almost nothing**: write its logs, refresh its cache and connect to its
  own database ([`infra/`](infra/)). It has no permission for a bucket, a voice service or a model.
- **A public demo can't use up the month**: per-user, per-deck, per-address and overall daily limits
  on voicing, photos, sandbox decks and joins. A clip is made once and kept while its card is in use.
- **No visitor's address is stored.** The limits count an address behind a keyed hash, and the
  counts of a day are deleted the next day.

## Running cost

Nothing: $0 a month. The app runs on Amplify's Basic plan, and "Amplify never bills you on Basic"
([pricing](https://aws.amazon.com/amplify/pricing/), read on 28 December 2026): an allowance that runs
out pauses that part of the app until the next month. No other AWS service is switched on. The app's
logs go to CloudWatch, where 5 GB a month is
[free](https://aws.amazon.com/cloudwatch/pricing/).

What the app spends is allowance. The busiest day, more than 35 builds and every test included, took 13% of a
month's processor time and under 3% of any other allowance, and wrote 0.7 MB of logs. Measured on the
live site on 28 and 29 December 2026:

| | Takes | Allowance a month |
|---|---|---|
| Voicing a new English card (6.4 s of speech) | 1.4 s of processor time | 5 vCPU-hours, builds included |
| Voicing a new Japanese card (4.9 s of speech) | 5.2 s of processor time | the same 5 hours |
| Starting the server after a quiet spell, and the five or six minutes it stays up | 1.5 to 2.2 s of processor time | the same 5 hours |
| Playing a card again | one look-up; the edge has the sound | 1 million requests |
| A ten-minute visit (the database goes back to sleep five minutes later) | 0.125 BCU-hours | 100 BCU-hours, or 200 hours awake |
| A 44-card deck with a voice and a photo on every card | about 20 MB | 1 GB of database |

Voicing stops at half of the processor time, which is about 6,400 new English cards or 1,700 Japanese
ones a month. After that the listener's own device reads. The daily job prints how much of that share is
used.

## Run it yourself

You need Node.js 22.12 or later.

**Without any cloud account** (an in-browser stand-in backend with the two sample decks, and the
real voice; the first start downloads the models, about 120 MB):

```bash
npm ci
npm run dev:fake        # then open http://localhost:3000/d/demo-maple-hollow
```

The voice runs on the processor, so `package.json` tells npm to skip a 245 MB download of
graphics-card libraries, which its runtime makes on x64 Linux. The npm that comes with Node.js 22
doesn't read that setting yet; there, `ONNXRUNTIME_NODE_INSTALL=skip npm ci` does the same.
`npm audit` names one advisory, in the `better-auth` that AWS's own client pins. It is about that
library's phone-number plugin, which this app doesn't use.

**Checks** (the same ones CI runs):

```bash
npm run lint
npm run typecheck
npm test                # the reader in both languages, card rules, clips, photos, sounds
docker run -d --name kt-pg -e POSTGRES_PASSWORD=pw -p 55432:5432 postgres:17-alpine
RLS_DATABASE_URL=postgres://postgres:pw@127.0.0.1:55432/postgres npm run test:rls
KT_FAKE_BACKEND=1 npx @aws-amplifygen3/adapter-nextjs   # the build Amplify runs; stops above 250 MB of server files
```

**With the real backend on your own machine** (Docker, and the AWS CLI; no AWS account needed):

```bash
printf 'KT_SEAT_SECRET=%s\n' "$(openssl rand -hex 32)" > .env.local
aws amplifygen3 local run
```

**On AWS**: [`infra/README.md`](infra/README.md) walks through the least-privilege role, the app,
the one secret and the first deploy.

**The landing-page demo and the lesson plan** play static clips from `public/voice/`, so they need
the server only for a visitor who types a spelling of their own. They are voiced the same way as a card
in a real deck: `npm run demo:clips` makes them again.

**The same pages bring their own Japanese fonts**, cut down to the letters they show, so a visitor's
first words don't wait for a font of 120 files. After changing a text there, run
`npm run front:fonts`. A test draws the pages and fails if a letter is missing.

## Built with the Agent Toolkit for AWS

The Amplify skill from the [Agent Toolkit for AWS](https://docs.aws.amazon.com/agent-toolkit/latest/userguide/skills.html)
(the competition rules call it the AWS Agent Toolkit) was installed for the coding agent used on
this project, and its references set several of the decisions above. Details and the install log:
[`docs/agent-toolkit.md`](docs/agent-toolkit.md).

## Credits

- Fonts: Fraunces, Shippori Mincho B1, Zen Kaku Gothic New and Klee One, all under the SIL Open
  Font License 1.1.
- The paper-cut pictures in the sample decks are drawn in code (SVG) for this project. The towns
  of Kazamine and Maple Hollow in the sample decks, and everyone in them, are made up; a real place
  with the same name, if there is one, is a different place.
- On the landing page: Suzuki Harunobu, *Young Women Playing Poem Cards*, c. 1766/67. The Art
  Institute of Chicago, Clarence Buckingham Collection. Public domain
  ([CC0](https://www.artic.edu/artworks/90463)).
- The voice: Kitten TTS 2 [Nano](https://huggingface.co/KittenML/kitten-tts-2-nano) and
  [Mini](https://huggingface.co/KittenML/kitten-tts-2-mini) by KittenML (Apache-2.0), run by ONNX
  Runtime (MIT). Dictionaries from [misaki](https://github.com/hexgrad/misaki) (Apache-2.0),
  CMUdict (BSD) and IPADIC through [lindera](https://github.com/lindera/lindera) (MIT). Every
  component and its licence: [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
- The other sounds (the drum, the paper, the bell) are synthesized in the browser at run time; there
  are no samples of anyone's recordings in the repository.

## Licence

[MIT](LICENSE)
