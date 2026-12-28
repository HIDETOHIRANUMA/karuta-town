// Voices the front page's lesson and keeps the result in the repository.
//
//   npm run demo:clips
//
// The first card of each sample town, twice: as the reader says it before the visitor's
// lesson (水上 as すいじょう, Houston as in Texas) and after it (みなかみ, HOW-stuhn). Each clip
// is made the way a clip in a real deck is, with the same reader, voice and pace, and named by
// the hash of its sounds. The audio goes to public/voice/, the word timings to
// src/content/demo-clips.json. A clip that is already there is kept.

import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Clip } from '@/components/voice/useClipPlayer';
import { demoClipName } from '@/content/demo-clips';
import { KAZAMINE, MAPLE_HOLLOW } from '@/content/sample-decks';
import { voiceCard } from '@/lib/server/voice';

const AUDIO = path.join(process.cwd(), 'public', 'voice');
const TIMINGS = path.join(process.cwd(), 'src', 'content', 'demo-clips.json');

const before = JSON.parse(await readFile(TIMINGS, 'utf8')) as Record<string, Clip>;
const after: Record<string, Clip> = {};
await mkdir(AUDIO, { recursive: true });

for (const deck of [KAZAMINE, MAPLE_HOLLOW]) {
  for (const taught of [false, true]) {
    const name = demoClipName(deck, taught);
    const { surface, reading } = deck.lesson;
    const readings = taught ? [...deck.readings, { surface, reading }] : deck.readings;
    const { key, spans, durationMs, fresh } = await voiceCard(
      { text: deck.cards[0].text, readings, lang: deck.lang },
      { voice: deck.voice, pace: 'slow' },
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
    console.log(`${fresh ? 'made' : 'kept'}  ${name}  ${durationMs} ms  ${after[name].spans.map((s) => `${s.text}=${s.says}@${s.timeMs}`).join(' ')}`);
  }
}

await writeFile(TIMINGS, `${JSON.stringify(after, null, 2)}\n`);
const playing = new Set(Object.values(after).map((clip) => `${clip.key}.mp3`));
for (const file of await readdir(AUDIO)) {
  if (file.endsWith('.mp3') && !playing.has(file)) await rm(path.join(AUDIO, file));
}
