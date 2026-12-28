// Voices the landing page's demo with Amazon Polly, once, and keeps the result in the repo.
//
//   npm run demo:clips             make the clips (AWS credentials from the default chain)
//   npm run demo:clips -- --dry    print the SSML and the characters Polly would bill; call nothing
//
// The demo plays the first card of each sample deck in two versions: as Polly reads it
// before the visitor's fix (水上, Houston), and after it (みなかみ, How stun). Each clip
// is made the way a clip in a real deck is made: the same SSML compiler, voice and
// pace, and the same file name, the SHA-256 of the SSML. The audio goes to
// public/voice/ and the word timings to src/content/demo-clips.json, so the demo plays
// static files and never wakes the backend. A clip that already exists is kept.
//
// Four clips, two Polly requests each (the audio, then the word timings); --dry prints
// what Polly will bill.

import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PollyClient } from '@aws-sdk/client-polly';
import type { Clip } from '@/components/voice/useClipPlayer';
import { demoClipKey } from '@/content/demo-clips';
import { KAZAHARA, MAPLE_HOLLOW, type SampleDeck } from '@/content/sample-decks';
import { synthesizeClip } from '@/lib/server/polly-request';
import { clipKey, clipTimings } from '@/lib/server/voice-pipeline';
import { billedCharacters, compileSpeech, type CompiledSpeech } from '@/lib/ssml';

const ROOT = process.cwd();
const AUDIO_DIR = path.join(ROOT, 'public', 'voice');
const TIMINGS = path.join(ROOT, 'src', 'content', 'demo-clips.json');
/** New decks read at the karuta reader's pace (the decks table's default). */
const PACE = 'slow' as const;
const CLIP_FILE = /^[0-9a-f]{64}\.mp3$/;

type Job = { name: string; deck: SampleDeck; fixed: boolean; text: string; compiled: CompiledSpeech; key: string; chars: number };

function plan(): Job[] {
  return [KAZAHARA, MAPLE_HOLLOW].flatMap((deck) => {
    const card = deck.cards[0];
    return [false, true].map((fixed) => {
      const readings = fixed ? [...deck.readings, { surface: deck.lesson.surface, reading: deck.lesson.reading }] : deck.readings;
      const compiled = compileSpeech(card.text, readings, { lang: deck.lang, pace: PACE });
      return {
        name: demoClipKey(deck.key, card.letter, fixed),
        deck,
        fixed,
        text: card.text,
        compiled,
        key: clipKey(deck.voice, compiled.ssml),
        chars: billedCharacters(compiled),
      };
    });
  });
}

/** The demo asks the visitor to tap the word Polly got wrong: say so if Polly heard it as more than one word. */
function checkLesson(job: Job, clip: Clip): string | null {
  if (job.fixed) return null;
  const { surface } = job.deck.lesson;
  const at = job.text.indexOf(surface);
  const whole = clip.spans.some((s) => s.start === at && s.end === at + surface.length);
  return whole ? null : `"${surface}" is not one word in Polly's timings: the visitor will need "widen" once.`;
}

async function main() {
  if (!existsSync(path.join(ROOT, 'package.json'))) throw new Error('Run this from the repository root: npm run demo:clips');
  const dry = process.argv.includes('--dry');
  const jobs = plan();

  if (dry) {
    for (const j of jobs) console.log(`${j.name}  ${j.deck.voice}  ${j.chars} characters\n  ${j.compiled.ssml}\n`);
    console.log(`${jobs.length} clips, ${jobs.reduce((n, j) => n + j.chars, 0) * 2} characters in all (audio + word timings).`);
    return;
  }

  const before = JSON.parse(await readFile(TIMINGS, 'utf8')) as Record<string, Clip>;
  const region = process.env.KT_AWS_REGION || process.env.AWS_REGION || 'us-east-1';
  const polly = new PollyClient({ region });
  await mkdir(AUDIO_DIR, { recursive: true });

  const after: Record<string, Clip> = {};
  for (const j of jobs) {
    const file = path.join(AUDIO_DIR, `${j.key}.mp3`);
    const kept = before[j.name];
    if (kept?.key === j.key && existsSync(file)) {
      after[j.name] = kept;
      console.log(`kept  ${j.name}`);
      continue;
    }
    const { audio, marks, billed } = await synthesizeClip(polly, j.compiled.ssml, j.deck.voice);
    await writeFile(file, audio);
    const { spans, durationMs } = clipTimings(j.compiled, marks, j.text);
    after[j.name] = { key: j.key, url: `/voice/${j.key}.mp3`, spans, durationMs };
    console.log(`made  ${j.name}  ${(audio.byteLength / 1024).toFixed(0)} KB, ${durationMs} ms, Polly billed ${billed ?? '?'} characters (estimate ${j.chars * 2})`);
    console.log(`      ${spans.map((s) => `${s.text}@${s.timeMs}`).join('  ')}`);
    const warning = checkLesson(j, after[j.name]);
    if (warning) console.warn(`      note: ${warning}`);
  }

  await writeFile(TIMINGS, `${JSON.stringify(after, null, 2)}\n`);
  // Audio for an older wording or reading book is no longer played by anything.
  const playing = new Set(Object.values(after).map((c) => `${c.key}.mp3`));
  for (const f of await readdir(AUDIO_DIR)) {
    if (CLIP_FILE.test(f) && !playing.has(f)) {
      await rm(path.join(AUDIO_DIR, f));
      console.log(`removed  public/voice/${f}`);
    }
  }
  console.log(`Polly region ${region}. Check the demo with npm run dev, then commit public/voice and src/content/demo-clips.json.`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
