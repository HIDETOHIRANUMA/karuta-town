import { createMp3Encoder } from 'wasm-media-encoders';
import { SAMPLE_RATE } from './wave';

/** 64 kbit/s mono: about 40 kB for a card. */
export async function encodeMp3(wave: Float32Array): Promise<Uint8Array> {
  const encoder = await createMp3Encoder();
  encoder.configure({ sampleRate: SAMPLE_RATE, channels: 1, bitrate: 64 });
  // The encoder hands out its own memory, so each piece is copied before the next call.
  const pieces: Uint8Array[] = [];
  for (let at = 0; at < wave.length; at += SAMPLE_RATE) pieces.push(encoder.encode([wave.subarray(at, at + SAMPLE_RATE)]).slice());
  pieces.push(encoder.finalize().slice());
  return Buffer.concat(pieces);
}
