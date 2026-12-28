// The two Amazon Polly requests behind every voice clip. The app (aws.ts) and
// scripts/make-demo-clips.ts both use this, so the landing demo is voiced exactly
// like a card in a real deck.

import { SynthesizeSpeechCommand, type PollyClient, type VoiceId } from '@aws-sdk/client-polly';

export type Synthesized = {
  audio: Uint8Array;
  /** Polly's word speech marks, one JSON object per line. */
  marks: string;
  /** Characters Polly says it billed, both requests together (speech marks are billed too). */
  billed?: number;
};

/** Polly is asked twice for one SSML: the audio, and the word timings. */
export async function synthesizeClip(client: PollyClient, ssml: string, voiceId: string): Promise<Synthesized> {
  const base = { Engine: 'neural' as const, Text: ssml, TextType: 'ssml' as const, VoiceId: voiceId as VoiceId };
  const [audio, marks] = await Promise.all([
    client.send(new SynthesizeSpeechCommand({ ...base, OutputFormat: 'mp3', SampleRate: '24000' })),
    client.send(new SynthesizeSpeechCommand({ ...base, OutputFormat: 'json', SpeechMarkTypes: ['word'] })),
  ]);
  if (!audio.AudioStream || !marks.AudioStream) throw new Error('Polly returned no stream');
  const counts = [audio.RequestCharacters, marks.RequestCharacters];
  const billed = counts.every((n) => typeof n === 'number') ? (counts as number[]).reduce((a, b) => a + b, 0) : undefined;
  return { audio: await audio.AudioStream.transformToByteArray(), marks: await marks.AudioStream.transformToString('utf-8'), billed };
}
