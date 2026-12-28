import 'server-only';

// Everything the server reads from its environment, in one place.
// Amplify injects the backend URL and publishable key; the S3 integration adds the bucket.

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

export const env = {
  backendUrl: () => need('AMPLIFY_BACKEND_URL'),
  publishableKey: () => need('AMPLIFY_BACKEND_PUBLISHABLE_KEY'),
  bucket: () => need('BUCKET_NAME'),
  bucketRegion: () => process.env.BUCKET_REGION || process.env.AWS_REGION || 'us-east-1',
  /** Polly runs in the app's own region unless told otherwise. */
  awsRegion: () => process.env.KT_AWS_REGION || process.env.AWS_REGION || 'us-east-1',
  /** HMAC key for seat codes, so a leaked code hash can't be guessed back offline. */
  seatSecret: () => need('KT_SEAT_SECRET'),
  cleanupSecret: () => need('KT_CLEANUP_SECRET'),
};

/** Daily limits that keep a public demo's AWS bill small. */
/**
 * Allowances, so a public demo can't run up a bill. Voice counts only new clips (a clip
 * that is already in S3 is free), photo checks count Rekognition calls. The monthly caps
 * bound the worst case: 6,000 clips of at most 90 characters, asked twice (audio and word
 * timings), is about 1.1 million Polly characters; 3,000 photo checks is 3,000 images.
 * Raise them for a real school year.
 */
export const LIMITS = {
  voicePerUser: 150,
  voicePerDeck: 400,
  voiceAll: 600,
  voiceMonth: 6000,
  photoPerUser: 40,
  photoChecksPerUser: 60,
  photoChecksAll: 300,
  photoChecksMonth: 3000,
  sandboxPerIp: 6,
  sandboxAll: 300,
  joinPerIp: 60,
  listenPerIp: 400,
};
