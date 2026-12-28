import { describe, expect, it } from 'vitest';
import { pluck, synth, YO, type Sfx } from '../sfx-synth';

const RATE = 44100;
const KINDS: Sfx[] = ['deal', 'cue', 'slap', 'reveal', 'claim', 'approve', 'fanfare'];

function peak(x: Float32Array) {
  let m = 0;
  for (const v of x) m = Math.max(m, Math.abs(v));
  return m;
}
function rms(x: Float32Array, from = 0, to = x.length) {
  let s = 0;
  for (let i = from; i < to; i++) s += x[i] * x[i];
  return Math.sqrt(s / Math.max(1, to - from));
}
/** Pitch by autocorrelation over a window after the attack. */
function pitch(x: Float32Array, rate: number, lo: number, hi: number) {
  const start = Math.round(0.05 * rate);
  const len = Math.round(0.08 * rate);
  let best = 0;
  let bestLag = 0;
  for (let lag = Math.floor(rate / hi); lag <= Math.ceil(rate / lo); lag++) {
    let c = 0;
    for (let i = start; i < start + len; i++) c += x[i] * x[i + lag];
    if (c > best) {
      best = c;
      bestLag = lag;
    }
  }
  return rate / bestLag;
}

describe('game sounds', () => {
  it.each(KINDS)('%s stays under the voice (peak at most -6 dBFS) and ends in silence', (kind) => {
    const x = synth(kind, RATE);
    expect(x.length).toBeGreaterThan(0.1 * RATE);
    expect(peak(x)).toBeLessThanOrEqual(0.501);
    expect(peak(x)).toBeGreaterThan(0.2);
    // The last 5 ms are silent, so nothing clicks when the sound stops.
    expect(peak(x.subarray(x.length - Math.round(0.005 * RATE)))).toBeLessThan(0.01);
    expect(x.every((v) => Number.isFinite(v))).toBe(true);
  });

  it('plucks the yo-scale notes in tune (within 10 cents)', () => {
    for (const hz of [YO[0], YO[3], YO[7]]) {
      const got = pitch(pluck(RATE, hz, 0.4), RATE, hz * 0.8, hz * 1.25);
      const cents = 1200 * Math.log2(got / hz);
      expect(Math.abs(cents)).toBeLessThan(10);
    }
  });

  it('lets a pluck ring and fade: louder at the start than half a second later', () => {
    const x = pluck(RATE, YO[4], 1.2);
    const early = rms(x, 0, Math.round(0.1 * RATE));
    const late = rms(x, Math.round(0.5 * RATE), Math.round(0.6 * RATE));
    expect(late).toBeLessThan(early * 0.5);
    expect(late).toBeGreaterThan(early * 0.01);
  });
});
