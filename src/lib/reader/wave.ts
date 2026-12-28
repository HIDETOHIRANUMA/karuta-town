// From what the model says to what a karuta reader says: a real rest between the lines of the
// verse, the same loudness for every card, and clean ends.

export const SAMPLE_RATE = 24_000;

export type Voicing = {
  wave: Float32Array;
  /** The first sample of each symbol of the speech, and at the end the last one's end. */
  starts: number[];
};

const ms = (milliseconds: number) => Math.round((milliseconds * SAMPLE_RATE) / 1000);
const STEP = ms(5);
/** Loudness of the speech itself (-18 dBFS), and the ceiling no sample goes over (-1 dBFS). */
const LEVEL = 0.126;
const CEILING = 0.89;
/** Below this share of the speech's loudness it is a pause. */
const QUIET = 0.06;

/** Loudness in steps of 5 ms. */
function loudness(wave: Float32Array): Float32Array {
  const out = new Float32Array(Math.ceil(wave.length / STEP));
  for (let i = 0; i < out.length; i++) {
    let sum = 0;
    const end = Math.min(wave.length, (i + 1) * STEP);
    for (let k = i * STEP; k < end; k++) sum += wave[k] * wave[k];
    out[i] = Math.sqrt(sum / (end - i * STEP));
  }
  return out;
}

/** The loudness of the voiced parts, pauses left out. */
function speechLevel(steps: Float32Array): number {
  const peak = steps.reduce((a, b) => Math.max(a, b), 0);
  let sum = 0;
  let count = 0;
  for (const v of steps) {
    if (v < peak * 0.1) continue;
    sum += v * v;
    count++;
  }
  return count ? Math.sqrt(sum / count) : 0;
}

/** Where to add silence so that the pause between two samples lasts `rest` in all. */
function silenceAt(steps: Float32Array, from: number, to: number, floor: number, rest: number): { at: number; add: number } {
  const first = Math.max(0, Math.floor(from / STEP));
  const last = Math.min(steps.length - 1, Math.ceil(to / STEP));
  let quietest = first;
  for (let i = first; i <= last; i++) if (steps[i] < steps[quietest]) quietest = i;
  let start = quietest;
  let end = quietest;
  while (start > 0 && steps[start - 1] < floor) start--;
  while (end < steps.length - 1 && steps[end + 1] < floor) end++;
  const already = steps[quietest] < floor ? (end - start + 1) * STEP : 0;
  return { at: Math.round((quietest + 0.5) * STEP), add: Math.max(0, rest - already) };
}

/** Everything a clip needs before it is encoded. `lineBreaks` are symbols; `restMs` is the pause at each. */
export function finishWave({ wave, starts }: Voicing, lineBreaks: number[], restMs: number): Voicing {
  const steps = loudness(wave);
  const level = speechLevel(steps);
  if (!level) return { wave, starts };
  const floor = level * QUIET;
  const rests = lineBreaks
    .map((symbol) => silenceAt(steps, starts[symbol] - ms(30), starts[Math.min(symbol + 2, starts.length - 1)] + ms(30), floor, ms(restMs)))
    .filter((rest) => rest.add > 0)
    .sort((a, b) => a.at - b.at);

  const loud = Array.from(steps.keys()).filter((i) => steps[i] >= floor);
  const begin = Math.max(0, loud[0] * STEP - ms(60));
  const finish = Math.min(wave.length, (loud.at(-1)! + 1) * STEP + ms(180));

  const out = new Float32Array(finish - begin + rests.reduce((sum, rest) => sum + rest.add, 0));
  const fade = ms(8);
  const gain = LEVEL / level;
  const edges = [begin, ...rests.map((rest) => rest.at), finish];
  let to = 0;
  for (let part = 0; part + 1 < edges.length; part++) {
    for (let i = edges[part]; i < edges[part + 1]; i++) {
      const edge = Math.min(1, (i - edges[part]) / fade, (edges[part + 1] - 1 - i) / fade);
      const x = wave[i] * gain * edge;
      // Round the few peaks that would go over the ceiling instead of cutting them.
      const size = Math.abs(x);
      out[to++] = size <= 0.6 ? x : Math.sign(x) * (0.6 + (CEILING - 0.6) * Math.tanh((size - 0.6) / (CEILING - 0.6)));
    }
    to += rests[part]?.add ?? 0;
  }
  const moved = (sample: number) => Math.min(out.length, Math.max(0, sample - begin) + rests.reduce((sum, rest) => sum + (rest.at <= sample ? rest.add : 0), 0));
  return { wave: out, starts: starts.map(moved) };
}
