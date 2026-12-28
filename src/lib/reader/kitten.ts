// The voice itself: Kitten TTS 2 (KittenML, Apache-2.0), run by ONNX Runtime inside this app's
// own server code. No speech service, no key, nothing billed by the character.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { InferenceSession, Tensor } from 'onnxruntime-node';
import type { Lang } from '../reading-book';
import type { Voicing } from './wave';

/** The model counts time in frames of 25 ms. */
const FRAME = 600;
/** A voice file is one style of 256 numbers for every length of text, up to 510 symbols. */
const STYLE = 256;
const LENGTHS = 510;

export class Narrator {
  private readonly styles = new Map<string, Float32Array>();
  private queue: Promise<unknown> = Promise.resolve();

  private constructor(
    private readonly folder: string,
    private readonly lang: Lang,
    private readonly session: InferenceSession,
    private readonly symbols: Record<string, number>,
  ) {}

  static async open(folder: string, lang: Lang): Promise<Narrator> {
    const session = await InferenceSession.create(path.join(folder, `${lang}.onnx`), { intraOpNumThreads: 2, interOpNumThreads: 1 });
    return new Narrator(folder, lang, session, JSON.parse(readFileSync(path.join(folder, 'symbols.json'), 'utf8')));
  }

  private style(voice: string, length: number): Float32Array {
    let all = this.styles.get(voice);
    if (!all) {
      const bytes = readFileSync(path.join(this.folder, 'voices', `${this.lang}-${voice}.f32`));
      all = new Float32Array(new Uint8Array(bytes).buffer);
      this.styles.set(voice, all);
    }
    const row = Math.min(length - 1, LENGTHS - 1);
    return all.slice(row * STYLE, (row + 1) * STYLE);
  }

  /** One card at a time: the function has two processors and the model uses both. */
  say(sounds: string, voice: string, speed: number): Promise<Voicing> {
    const turn = this.queue.then(() => this.run(sounds, voice, speed));
    this.queue = turn.catch(() => {});
    return turn;
  }

  private async run(sounds: string, voice: string, speed: number): Promise<Voicing> {
    // A symbol the model never learned is left out, and takes no time.
    const known = [...sounds].map((symbol) => this.symbols[symbol] !== undefined);
    const ids = [0, ...[...sounds].filter((_, i) => known[i]).map((symbol) => this.symbols[symbol]), 10, 0];
    const out = await this.session.run({
      input_ids: new Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]),
      style: new Tensor('float32', this.style(voice, ids.length), [1, STYLE]),
      speed: new Tensor('float32', Float32Array.of(speed), [1]),
    });
    const wave = out.waveform.data as Float32Array;
    const frames = Array.from(out.durations.data as BigInt64Array, Number);
    // The model says how many frames each symbol took: the exact time of every word.
    const starts: number[] = [];
    let at = frames[0] * FRAME;
    let next = 1;
    for (const isKnown of known) {
      starts.push(at);
      if (isKnown) at += frames[next++] * FRAME;
    }
    starts.push(at);
    return { wave, starts };
  }
}
