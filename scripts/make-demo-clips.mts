// Voices the cards of the app's static pages and keeps the result in the repository.
//
//   npm run demo:clips
//
// The front page's lesson: the first card of each sample town, twice, as the reader says it
// before the visitor's lesson (水上 as すいじょう, Houston as in Texas) and after it (みなかみ,
// HOW-stuhn). And the six cards of the lesson plan, in both languages. Each clip is made the
// way a clip in a real deck is, with the same reader, voice and pace, and named by the hash of
// its sounds. The audio goes to public/voice/, the word timings to src/content/*-clips.json.
// A clip that is already there is kept.

import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Clip } from '@/components/voice/useClipPlayer';
import { demoClipName } from '@/content/demo-clips';
import { lessonClipName } from '@/content/lesson-clips';
import { LESSONS, PLAN_VOICE } from '@/content/lessons';
import { KAZAMINE, MAPLE_HOLLOW } from '@/content/sample-decks';
import type { CardToRead } from '@/lib/reader';
import { voiceCard } from '@/lib/server/voice';

const AUDIO = path.join(process.cwd(), 'public', 'voice');
const playing = new Set<string>();
await mkdir(AUDIO, { recursive: true });

async function makeClips(file: string, cards: { name: string; voice: string; card: CardToRead }[]) {
  const timings = path.join(process.cwd(), 'src', 'content', file);
  const before = JSON.parse(await readFile(timings, 'utf8')) as Record<string, Clip>;
  const after: Record<string, Clip> = {};
  for (const { name, voice, card } of cards) {
    const { key, spans, durationMs, fresh } = await voiceCard(
      card,
      { voice, pace: 'slow' },
      {
        find: async (hash) => {
          const kept = Object.values(before).find((clip) => clip.key === hash);
          // The timings of a kept clip are kept with it; only its length is asked for here.
          return kept && existsSync(path.join(AUDIO, `${hash}.mp3`)) ? { startsMs: [], durationMs: kept.durationMs } : null;
        },
        save: async (hash, _voice, clip) => void (await writeFile(path.join(AUDIO, `${hash}.mp3`), clip.audio)),
        allow: async () => {},
      },
    );
    after[name] = fresh ? { key, url: `/voice/${key}.mp3`, spans, durationMs } : before[name];
    playing.add(`${key}.mp3`);
    console.log(`${fresh ? 'made' : 'kept'}  ${name}  ${durationMs} ms  ${after[name].spans.map((s) => `${s.text}=${s.says}@${s.timeMs}`).join(' ')}`);
  }
  await writeFile(timings, `${JSON.stringify(after, null, 2)}\n`);
}

await makeClips(
  'demo-clips.json',
  [KAZAMINE, MAPLE_HOLLOW].flatMap((deck) =>
    [false, true].map((taught) => {
      const { surface, reading } = deck.lesson;
      const readings = taught ? [...deck.readings, { surface, reading }] : deck.readings;
      return { name: demoClipName(deck, taught), voice: deck.voice, card: { text: deck.cards[0].text, readings, lang: deck.lang } };
    }),
  ),
);
await makeClips(
  'lesson-clips.json',
  (['en', 'ja'] as const).flatMap((lang) =>
    LESSONS[lang].steps.map((step) => ({ name: lessonClipName(lang, step.scene), voice: PLAN_VOICE[lang], card: { text: step.verse, yomi: step.yomi, readings: [], lang } })),
  ),
);

for (const file of await readdir(AUDIO)) {
  if (file.endsWith('.mp3') && !playing.has(file)) await rm(path.join(AUDIO, file));
}
