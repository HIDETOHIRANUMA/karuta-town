import 'server-only';
import { PollyClient, SynthesizeSpeechCommand, type VoiceId } from '@aws-sdk/client-polly';
import { DetectModerationLabelsCommand, RekognitionClient } from '@aws-sdk/client-rekognition';
import { DeleteObjectCommand, DeleteObjectsCommand, GetObjectCommand, HeadObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from './env';

let s3: S3Client | null = null;
let polly: PollyClient | null = null;
let rekognition: RekognitionClient | null = null;
const s3c = () => (s3 ??= new S3Client({ region: env.bucketRegion() }));
const pollyc = () => (polly ??= new PollyClient({ region: env.awsRegion() }));
// Rekognition reads the photo straight from S3, which only works in the bucket's own region.
const rekc = () => (rekognition ??= new RekognitionClient({ region: env.bucketRegion() }));

export const storage = {
  async exists(key: string): Promise<boolean> {
    try {
      await s3c().send(new HeadObjectCommand({ Bucket: env.bucket(), Key: key }));
      return true;
    } catch (e) {
      const status = (e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
      if (status === 404 || status === 403) return false;
      throw e;
    }
  },
  async head(key: string): Promise<{ size: number; type: string } | null> {
    try {
      const h = await s3c().send(new HeadObjectCommand({ Bucket: env.bucket(), Key: key }));
      return { size: h.ContentLength ?? 0, type: h.ContentType ?? '' };
    } catch {
      return null;
    }
  },
  async getText(key: string): Promise<string | null> {
    try {
      const o = await s3c().send(new GetObjectCommand({ Bucket: env.bucket(), Key: key }));
      return (await o.Body?.transformToString('utf-8')) ?? null;
    } catch {
      return null;
    }
  },
  async put(key: string, body: Uint8Array | string, contentType: string): Promise<void> {
    await s3c().send(
      new PutObjectCommand({ Bucket: env.bucket(), Key: key, Body: body, ContentType: contentType, CacheControl: 'public, max-age=31536000, immutable' }),
    );
  },
  async remove(key: string): Promise<void> {
    await s3c().send(new DeleteObjectCommand({ Bucket: env.bucket(), Key: key }));
  },
  /** Every object under a prefix, with its age, a page at a time. */
  async *list(prefix: string): AsyncGenerator<{ key: string; modified: Date }> {
    let token: string | undefined;
    do {
      const page = await s3c().send(new ListObjectsV2Command({ Bucket: env.bucket(), Prefix: prefix, ContinuationToken: token }));
      for (const o of page.Contents ?? []) if (o.Key) yield { key: o.Key, modified: o.LastModified ?? new Date(0) };
      token = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (token);
  },
  async removeMany(keys: string[]): Promise<number> {
    for (let i = 0; i < keys.length; i += 1000) {
      const chunk = keys.slice(i, i + 1000).map((Key) => ({ Key }));
      await s3c().send(new DeleteObjectsCommand({ Bucket: env.bucket(), Delete: { Objects: chunk, Quiet: true } }));
    }
    return keys.length;
  },
  /** Delete every object under a prefix (a deck's photos). Returns how many went. */
  async removePrefix(prefix: string): Promise<number> {
    let removed = 0;
    let token: string | undefined;
    do {
      const page = await s3c().send(new ListObjectsV2Command({ Bucket: env.bucket(), Prefix: prefix, ContinuationToken: token }));
      const keys = (page.Contents ?? []).map((o) => ({ Key: o.Key! }));
      if (keys.length) {
        await s3c().send(new DeleteObjectsCommand({ Bucket: env.bucket(), Delete: { Objects: keys, Quiet: true } }));
        removed += keys.length;
      }
      token = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (token);
    return removed;
  },
  /** A link to read one object for an hour. */
  readUrl(key: string, seconds = 3600): Promise<string> {
    return getSignedUrl(s3c(), new GetObjectCommand({ Bucket: env.bucket(), Key: key }), { expiresIn: seconds });
  },
  /** A link to upload exactly one JPEG of exactly `size` bytes, for five minutes. */
  uploadUrl(key: string, size: number): Promise<string> {
    return getSignedUrl(s3c(), new PutObjectCommand({ Bucket: env.bucket(), Key: key, ContentType: 'image/jpeg', ContentLength: size }), {
      expiresIn: 300,
      signableHeaders: new Set(['content-type', 'content-length']),
    });
  },
};

export type SpeechMarkLine = string;

export const voice = {
  /** Polly is asked twice for one SSML: the audio, and the word timings. */
  async synthesize(ssml: string, voiceId: string): Promise<{ audio: Uint8Array; marks: SpeechMarkLine }> {
    const base = { Engine: 'neural' as const, Text: ssml, TextType: 'ssml' as const, VoiceId: voiceId as VoiceId };
    const [audio, marks] = await Promise.all([
      pollyc().send(new SynthesizeSpeechCommand({ ...base, OutputFormat: 'mp3', SampleRate: '24000' })),
      pollyc().send(new SynthesizeSpeechCommand({ ...base, OutputFormat: 'json', SpeechMarkTypes: ['word'] })),
    ]);
    if (!audio.AudioStream || !marks.AudioStream) throw new Error('Polly returned no stream');
    return { audio: await audio.AudioStream.transformToByteArray(), marks: await marks.AudioStream.transformToString('utf-8') };
  },
};

export const moderation = {
  /** Top-level unsafe-content categories Rekognition finds in a photo (empty when it finds none). */
  async check(key: string): Promise<string[]> {
    const out = await rekc().send(
      new DetectModerationLabelsCommand({ Image: { S3Object: { Bucket: env.bucket(), Name: key } }, MinConfidence: 60 }),
    );
    const names = new Set<string>();
    for (const l of out.ModerationLabels ?? []) {
      const top = l.ParentName || l.Name;
      if (top) names.add(top);
    }
    return [...names];
  },
};
