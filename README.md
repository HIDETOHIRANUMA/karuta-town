<p align="center">
  <img src="docs/images/landing.jpg" alt="Karuta Town: every town has words only it knows how to say" width="880">
</p>

# Karuta Town

**A class, a club or a whole town writes its own karuta card game, one letter per person, and
teaches the reading voice how to say its own place names.**

[Open the app](https://APP_URL) · [Watch the 3-minute demo](https://VIDEO_URL) ·
[Read the build story](https://ARTICLE_URL)

Category: **Personal Expression** · Built on AWS Amplify Gen 3 with Amazon Polly, Amazon
Rekognition and Amazon S3 · MIT licence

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
  <img src="docs/images/board.jpg" alt="The claim board: 26 letters, six of them written, each with its author" width="880">
</p>

- **Every letter, one author.** The board shows each letter as open, claimed, written or approved,
  and refreshes every few seconds. If two people tap the same letter at once, the database lets
  exactly one of them have it, and the other is told straight away.
- **Write the card.** The verse, a syllable meter that counts the 5-7-5 rhythm (a hint, never a
  rule), the first sound checked against the letter, and a photo for the picture card.
- **Hear it, and teach it.** A neural voice reads the card with each word lit as it is spoken. When
  it gets a word wrong, tap that word, type how your town says it, and every card that uses the
  word is read that way from then on.
- **The teacher approves.** Cards and photos wait for the deck's owner. Amazon Rekognition looks
  at every photo first and the teacher sees what it flagged.
- **Seat cards for children with no email.** One A4 sheet of cards, each with a name, a QR code
  and a code of its own. Scan, and you are in the deck as yourself. A lost card gets a new code.
- **Back to paper.** A4 sheets, nine cards a page, reading cards and picture cards, ready to cut.
- **Play night.** The phone becomes the reader: shuffle, read, show the picture, keep score. Every
  voice and approved photo is fetched first, so the game keeps going when the school Wi-Fi drops.
- **Share it.** A public listening page with only the approved cards, photos and voices.
- **Try it in one tap.** A sandbox deck in Japanese or English that deletes itself after three days.

<table>
  <tr>
    <td width="50%"><img src="docs/images/fix.jpg" alt="Tapping Houston and typing how the town says it"></td>
    <td width="50%"><img src="docs/images/play.jpg" alt="Play night: the reading card, the picture card and the score"></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/print.jpg" alt="A4 print sheet of reading cards with the town's readings under the words"></td>
    <td width="50%"><img src="docs/images/seats.jpg" alt="Seat cards with QR codes for children who have no email address"></td>
  </tr>
</table>

## The aha: a reading book per deck, compiled into every request

The obvious way to fix a mispronounced name is a pronunciation lexicon. Amazon Polly
[stores up to 100 lexicons per account in each Region](https://docs.aws.amazon.com/general/latest/gr/pol.html)
and [applies up to five per request](https://docs.aws.amazon.com/polly/latest/dg/limits.html).
That is plenty for one app, and nowhere near one per town.

So each deck keeps its own **reading book** in Postgres (one row per word, unique per deck), and
the server compiles it into SSML every time a card is voiced, with only the entries that card uses:

```xml
<!-- Japanese: Polly's own yomigana alphabet -->
<speak><prosody rate="85%"><phoneme alphabet="x-amazon-yomigana" ph="みなかみ">水上</phoneme>の
<break time="250ms"/>橋をわたれば <break time="250ms"/>学校だ</prosody></speak>

<!-- English -->
<speak><prosody rate="85%"><sub alias="How stun">Houston</sub> Street at dawn
<break time="300ms"/> the bakery’s lights come on <break time="300ms"/> warm bread on the air</prosody></speak>
```

Two things fall out of that:

1. **Each clip is made once.** The SHA-256 of the voice and the SSML names the clip in S3. Teaching
   one reading changes the SSML of exactly the cards that contain the word, so only those are voiced
   again; every other card plays from S3 without calling Polly.
2. **One set of speech marks does two jobs.** Polly's word speech marks give each word's `start`
   and `end` as [byte offsets into the text it was sent](https://docs.aws.amazon.com/polly/latest/dg/output.html),
   here the SSML, not as characters. A kana or an everyday kanji is three bytes in UTF-8. Karuta Town maps
   bytes to string positions and SSML positions back to the card's own text
   ([`src/lib/speechmarks.ts`](src/lib/speechmarks.ts)). The same spans light each word while it is
   read and tell the app exactly which word a child tapped, so the fix lands on the right word even
   in a language without spaces.

## How it fits together

```mermaid
flowchart LR
  subgraph Device["Phone or classroom PC"]
    UI["Next.js pages"]
    IMG["Photo redrawn on a canvas<br/>(location data dropped)"]
  end
  subgraph Amplify["AWS Amplify Gen 3"]
    API["Data API + Better Auth"]
    PG[("Postgres 17<br/>row level security")]
    SSR["Server routes<br/>(Amplify Hosting)"]
  end
  subgraph AWS["Called with the app's own role"]
    direction TB
    Polly["Amazon Polly<br/>neural voice, SSML, speech marks"]
    S3[("Amazon S3<br/>voice clips and photos")]
    Rek["Amazon Rekognition<br/>moderation labels"]
  end
  GH["GitHub Actions<br/>checks, daily keep-alive"]

  UI -->|claims, cards, readings| API --> PG
  UI -->|voice a card| SSR
  SSR -->|reading book as SSML| Polly
  SSR -->|clip named by SHA-256| S3
  SSR -->|check a photo| Rek
  S3 -.->|photo| Rek
  IMG -->|presigned PUT| S3
  GH -->|health, cleanup| SSR
```

- **The browser talks to the database directly**, through the Amplify Data API, as the signed-in
  user. Row level security decides what each person can read and write.
- **Server routes do only what needs AWS credentials or a secret**: voicing cards, signing photo
  uploads, moderation, seat codes, invites, sandbox decks and cleanup.
- **No WebSockets and no cron inside the app**: the board polls every six seconds while someone is
  using it, and a GitHub Actions schedule calls the health and cleanup routes once a day.
- **It stays inside the free plan's allowances.** Every request wakes the database, which then stays
  awake for a few minutes, and on Amplify's Basic plan an allowance that runs out pauses that part
  of the app until the next month ([pricing](https://aws.amazon.com/amplify/pricing/)). So a page
  nobody has touched for ten minutes stops polling until the next tap, play night and the print
  sheets never poll, and only a push to the `release` branch builds and deploys.
- Photos never pass through the server (its request bodies are capped at 6 MB): the browser shrinks
  the photo and uploads it straight to S3 with a presigned URL.

## What the database itself guarantees

All of this is in one migration,
[`migrations/20261228064449_decks_members_cards_readings.sql`](migrations/20261228064449_decks_members_cards_readings.sql),
and tested on every push against Postgres 17 ([`tests/rls/policies.test.ts`](tests/rls/policies.test.ts)).

| Risk | What stops it |
|---|---|
| Two people take the same letter | `unique (deck_id, letter)` on `cards` |
| A writer takes more letters than the deck allows | `cards_guard` trigger, with an advisory lock per writer so two quick taps can't both pass the count |
| Someone outside a deck reads its cards or reading book | Row level security on every table, through two helpers in a `private` schema the Data API does not serve, which return only the caller's own decks |
| A writer approves their own card or photo | Column grants plus `cards_guard`: only the deck's owner changes approval, and an edit after approval sends the card back |
| Moderation results are forged from the browser | Photo state and labels are set by the server; the owner can only approve or reject |
| A seat code is read out of the database, or guessed | Codes are stored as HMAC-SHA256 with a server-only key and compared in constant time; joins are limited to 60 tries per address per day, and addresses are counted only as hashes |

## Privacy and safety

- **Children need no email address.** A seat card signs a child in as a guest account that belongs
  to that one deck and is deleted with it.
- **Photos lose their location before they leave the device.** The browser redraws each photo on a
  canvas at up to 1,600 px, which drops EXIF and GPS data, then uploads the JPEG.
- **Nothing is shared until the teacher says so.** Shared pages and print sheets show only approved
  cards and approved photos, read through short-lived signed URLs. The S3 bucket stays private.
- **Only the publishable key reaches the browser.** The service role and AWS credentials are used
  in server routes only.
- **The app's AWS role is its own, written before the app was created**: Polly synthesis, Rekognition moderation, and read/write
  under two prefixes of one bucket, plus the logging and backend permissions every Amplify app
  needs ([`infra/`](infra/)).
- **A public demo can't run up a bill**: per-user, per-deck, per-address and overall daily limits on
  voicing, photos, sandbox decks and joins, and monthly caps on the two paid calls (6,000 new voice
  clips and 3,000 photo checks a month). A clip that is already in S3 costs nothing to play again,
  and asking about a photo that was already checked doesn't call Rekognition twice.

## Running cost

<!-- COST: fill in from the live app before publishing: Polly characters from voice_clips, Rekognition calls, S3 storage, BCU-hours. -->

## Run it yourself

You need Node.js 22.12 or later.

**Without any cloud account** (an in-browser stand-in backend with the two sample decks):

```bash
npm ci
npm run dev:fake        # then open http://localhost:3000/d/demo-maple-hollow
```

**Checks** (the same ones CI runs):

```bash
npm run lint
npm run typecheck
npm test                # kana rules, SSML compiler, speech-mark mapping, card checks, sounds
docker run -d --name kt-pg -e POSTGRES_PASSWORD=pw -p 55432:5432 postgres:17-alpine
RLS_DATABASE_URL=postgres://postgres:pw@127.0.0.1:55432/postgres npm run test:rls
```

**On AWS**: [`infra/README.md`](infra/README.md) walks through the bucket, the least-privilege role,
the app in `full` role-permissions mode, the two secrets and deploys from a `release` branch.

**The landing-page demo** plays static clips from `public/voice/`, so it never wakes the backend.
They are voiced once, the same way as a card in a real deck:

```bash
npm run demo:clips -- --dry   # the SSML for each clip, and what Polly will bill
npm run demo:clips            # with AWS credentials; writes public/voice/ and src/content/demo-clips.json
```

## Built with the Agent Toolkit for AWS

<!-- AGENT-TOOLKIT: tell the owner before this section goes public. -->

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
- Sounds are synthesized in the browser at run time; there are no audio samples in the repository.

## Licence

[MIT](LICENSE)
