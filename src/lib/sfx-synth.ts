// The game's sounds, made from numbers instead of recordings: no sample licences, a few KB
// of code, and the same result in the browser and in the tests that measure them.
//
// Every function returns mono samples in [-1, 1] at the given rate. Levels are set so the
// loudest sound peaks at -6 dBFS, under the reader voice, and every sound ends in silence.

export type Sfx = 'deal' | 'cue' | 'slap' | 'reveal' | 'claim' | 'approve' | 'fanfare';

/** A small fast PRNG, so a sound is the same every time (and in tests). */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 4294967296) * 2 - 1;
  };
}

const TAU = Math.PI * 2;

/** One-pole low-pass, in place. */
function lowpass(x: Float32Array, rate: number, hz: number) {
  const a = Math.exp((-TAU * hz) / rate);
  let y = 0;
  for (let i = 0; i < x.length; i++) {
    y = (1 - a) * x[i] + a * y;
    x[i] = y;
  }
}

/** One-pole high-pass, in place. */
function highpass(x: Float32Array, rate: number, hz: number) {
  const a = Math.exp((-TAU * hz) / rate);
  let lp = 0;
  for (let i = 0; i < x.length; i++) {
    lp = (1 - a) * x[i] + a * lp;
    x[i] = x[i] - lp;
  }
}

/** Two-pole resonant band-pass (RBJ), centre may move over time. */
function bandpass(x: Float32Array, rate: number, hzAt: (i: number) => number, q: number) {
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const w = (TAU * hzAt(i)) / rate;
    const alpha = Math.sin(w) / (2 * q);
    const b0 = alpha,
      b2 = -alpha,
      a0 = 1 + alpha,
      a1 = -2 * Math.cos(w),
      a2 = 1 - alpha;
    const y = (b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = y;
    x[i] = y;
  }
}

/** Attack-decay envelope; the last fifth fades out on a raised cosine, so nothing clicks. */
function envelope(x: Float32Array, rate: number, attackMs: number, decayMs: number) {
  const a = Math.max(1, Math.round((attackMs / 1000) * rate));
  const tail = Math.max(Math.round(0.006 * rate), Math.round(x.length * 0.2));
  const fadeFrom = x.length - tail;
  for (let i = 0; i < x.length; i++) {
    const att = i < a ? i / a : 1;
    const dec = Math.exp(-((i - a > 0 ? i - a : 0) / rate) / (decayMs / 1000));
    const fade = i > fadeFrom ? 0.5 + 0.5 * Math.cos((Math.PI * (i - fadeFrom)) / tail) : 1;
    x[i] *= att * dec * fade;
  }
}

function normalize(x: Float32Array, peak: number) {
  let m = 0;
  for (const v of x) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= peak / m;
  return x;
}

function mixInto(out: Float32Array, src: Float32Array, at: number, gain = 1) {
  for (let i = 0; i < src.length && at + i < out.length; i++) out[at + i] += src[i] * gain;
}

/**
 * A plucked string (Karplus-Strong) with a pluck-position comb, close to a koto string:
 * bright at the attack, mellow as it rings.
 */
export function pluck(rate: number, hz: number, seconds: number, seed = 7, brightness = 0.5): Float32Array {
  const n = Math.round(seconds * rate);
  const out = new Float32Array(n);
  // The two-point average below adds half a sample of delay; take it off so the pitch is right.
  const delay = rate / hz - 0.5;
  const size = Math.ceil(delay) + 2;
  const ring = new Float32Array(size);
  const r = rng(seed);
  for (let i = 0; i < size; i++) ring[i] = r();
  lowpass(ring, rate, 2000 + brightness * 6000);
  // Loss per round trip for a ring (T60) of about 2 s at 440 Hz, a little shorter higher up.
  const loss = Math.pow(0.001, 1 / (hz * (2.4 - Math.min(1.2, hz / 1000))));
  let w = 0;
  let last = 0;
  for (let i = 0; i < n; i++) {
    const p = (((w - delay) % size) + size) % size;
    const i0 = Math.floor(p);
    const f = p - i0;
    const delayed = ring[i0] * (1 - f) + ring[(i0 + 1) % size] * f;
    const y = 0.5 * (delayed + last) * loss;
    last = delayed;
    out[i] = y;
    ring[w] = y;
    w = (w + 1) % size;
  }
  // Pluck nearer the bridge than the middle: a comb that thins the low partials a little.
  const d = Math.max(1, Math.round((rate / hz) * 0.18));
  for (let i = out.length - 1; i >= d; i--) out[i] -= 0.6 * out[i - d];
  envelope(out, rate, 1.5, seconds * 800);
  return out;
}

/** Yo scale (no semitones), the sound of Japanese folk song: D E G A B. */
export const YO = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99];

export function synth(kind: Sfx, rate = 44100): Float32Array {
  const r = rng(kind.length * 977 + 13);
  switch (kind) {
    case 'deal': {
      // A card sliding off the pile: band-passed noise whose band rises.
      const n = Math.round(0.22 * rate);
      const x = new Float32Array(n);
      for (let i = 0; i < n; i++) x[i] = r();
      bandpass(x, rate, (i) => 1800 + 3200 * (i / n), 1.4);
      envelope(x, rate, 12, 55);
      return normalize(x, 0.32);
    }
    case 'cue': {
      // Two strokes of hyoshigi (wooden clappers), as a reader's "here comes the card".
      const out = new Float32Array(Math.round(0.42 * rate));
      for (const [at, pitch] of [
        [0, 1.0],
        [0.15, 1.06],
      ] as const) {
        const m = Math.round(0.09 * rate);
        const hit = new Float32Array(m);
        for (let i = 0; i < m; i++) {
          const t = i / rate;
          hit[i] = 0.7 * Math.sin(TAU * 1150 * pitch * t) + 0.45 * Math.sin(TAU * 2630 * pitch * t) + 0.25 * Math.sin(TAU * 3980 * pitch * t) + 0.35 * r() * Math.exp(-t / 0.004);
        }
        envelope(hit, rate, 0.3, 18);
        mixInto(out, hit, Math.round(at * rate));
      }
      return normalize(out, 0.42);
    }
    case 'slap': {
      // A hand on a card on tatami: a soft low thump and a paper snap.
      const n = Math.round(0.26 * rate);
      const thump = new Float32Array(n);
      let phase = 0;
      for (let i = 0; i < n; i++) {
        const t = i / rate;
        phase += (TAU * (55 + 95 * Math.exp(-t / 0.03))) / rate;
        thump[i] = Math.sin(phase);
      }
      envelope(thump, rate, 0.8, 70);
      const snap = new Float32Array(n);
      for (let i = 0; i < n; i++) snap[i] = r();
      highpass(snap, rate, 2500);
      envelope(snap, rate, 0.2, 14);
      const out = new Float32Array(n);
      mixInto(out, thump, 0, 1);
      mixInto(out, snap, 0, 0.55);
      return normalize(out, 0.5);
    }
    case 'reveal': {
      const out = new Float32Array(Math.round(1.3 * rate));
      mixInto(out, pluck(rate, YO[4], 1.2, 3, 0.55), 0, 1);
      mixInto(out, pluck(rate, YO[7], 1.0, 5, 0.4), Math.round(0.07 * rate), 0.55);
      return normalize(out, 0.34);
    }
    case 'claim': {
      const out = new Float32Array(Math.round(0.6 * rate));
      mixInto(out, pluck(rate, YO[3], 0.55, 11, 0.6), 0, 1);
      return normalize(out, 0.3);
    }
    case 'approve': {
      // The owner's seal: a dull press and one bright string.
      const n = Math.round(0.9 * rate);
      const out = new Float32Array(n);
      const press = new Float32Array(Math.round(0.12 * rate));
      for (let i = 0; i < press.length; i++) press[i] = Math.sin((TAU * 90 * i) / rate) + 0.3 * r();
      lowpass(press, rate, 700);
      envelope(press, rate, 1, 30);
      mixInto(out, press, 0, 0.9);
      mixInto(out, pluck(rate, YO[5], 0.8, 17, 0.5), Math.round(0.05 * rate), 0.6);
      return normalize(out, 0.4);
    }
    case 'fanfare': {
      // Up the yo scale and a closing chord, like a koto glissando that settles.
      const out = new Float32Array(Math.round(2.6 * rate));
      [0, 1, 2, 3, 4, 5, 6, 7].forEach((k, i) => mixInto(out, pluck(rate, YO[k], 1.4, 21 + i, 0.5), Math.round(i * 0.085 * rate), 0.8));
      const end = Math.round(0.85 * rate);
      [YO[0], YO[3], YO[5], YO[7]].forEach((hz, i) => mixInto(out, pluck(rate, hz, 1.7, 41 + i, 0.45), end + Math.round(i * 0.012 * rate), 0.7));
      return normalize(out, 0.5);
    }
  }
}
