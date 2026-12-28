'use client';

import { synth, type Sfx } from '@/lib/sfx-synth';

// One audio graph for the game's sounds: each sound is made once per sample rate, played with a
// stereo position, sent to a small room, and capped by a limiter so nothing ever clips.

const OFF_KEY = 'kt_sfx_off';
let ctx: AudioContext | null = null;
let out: AudioNode | null = null;
let room: ConvolverNode | null = null;
const buffers = new Map<Sfx, AudioBuffer>();

export function sfxOn(): boolean {
  return typeof window !== 'undefined' && localStorage.getItem(OFF_KEY) !== '1';
}
export function setSfxOn(on: boolean) {
  localStorage.setItem(OFF_KEY, on ? '0' : '1');
}

function graph(): AudioContext {
  if (ctx && out) return ctx;
  ctx = new AudioContext();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 4;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.12;
  limiter.connect(ctx.destination);
  // A small wooden room: 0.45 s of decaying, darkened noise.
  const len = Math.round(ctx.sampleRate * 0.45);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      lp = 0.7 * lp + 0.3 * (Math.random() * 2 - 1);
      d[i] = lp * Math.exp(-i / (len * 0.22));
    }
  }
  room = ctx.createConvolver();
  room.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  room.connect(wet).connect(limiter);
  out = limiter;
  return ctx;
}

export function playSfx(kind: Sfx, opts: { pan?: number; gain?: number; delay?: number } = {}) {
  if (!sfxOn()) return;
  try {
    const ac = graph();
    if (ac.state === 'suspended') void ac.resume();
    let buf = buffers.get(kind);
    if (!buf) {
      const data = synth(kind, ac.sampleRate);
      buf = ac.createBuffer(1, data.length, ac.sampleRate);
      buf.getChannelData(0).set(data);
      buffers.set(kind, buf);
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const gain = ac.createGain();
    gain.gain.value = opts.gain ?? 1;
    const pan = ac.createStereoPanner();
    pan.pan.value = opts.pan ?? 0;
    src.connect(gain).connect(pan);
    pan.connect(out!);
    pan.connect(room!);
    src.start(ac.currentTime + (opts.delay ?? 0));
  } catch {
    // No audio device (or the browser refused): the game goes on in silence.
  }
}
