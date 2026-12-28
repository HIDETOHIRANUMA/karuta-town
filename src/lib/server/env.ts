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
  /** Polly and Rekognition run in the app's own region unless told otherwise. */
  awsRegion: () => process.env.KT_AWS_REGION || process.env.AWS_REGION || 'us-east-1',
  /** HMAC key for seat codes, so a leaked code hash can't be guessed back offline. */
  seatSecret: () => need('KT_SEAT_SECRET'),
  cleanupSecret: () => need('KT_CLEANUP_SECRET'),
};

/** Daily limits that keep a public demo's AWS bill small. */
export const LIMITS = {
  voicePerUser: 300,
  voicePerDeck: 1500,
  voiceAll: 6000,
  photoPerUser: 40,
  sandboxPerIp: 6,
  sandboxAll: 300,
  joinPerIp: 60,
  listenPerIp: 400,
};
