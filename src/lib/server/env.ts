import 'server-only';

// Everything the server reads from its environment, in one place.
// Amplify injects the backend URL and publishable key; the two secrets are set once by hand.

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

export const env = {
  backendUrl: () => need('AMPLIFY_BACKEND_URL'),
  publishableKey: () => need('AMPLIFY_BACKEND_PUBLISHABLE_KEY'),
  /** HMAC key for seat codes (so a leaked hash can't be guessed back offline), photo links and visitors' addresses. */
  seatSecret: () => need('KT_SEAT_SECRET'),
  cleanupSecret: () => need('KT_CLEANUP_SECRET'),
};

/**
 * Allowances. The app runs on Amplify's free plan, which never bills: when a monthly allowance
 * is used up, that part of the app pauses until the next month. So these limits guard the
 * month, not a wallet. Only new clips count; one that is already there costs nothing.
 *
 * Voicing a card takes one to six seconds of processor time. The plan has five hours of it a
 * month, builds and pages included, and the voice may use half. After that the visitor's own
 * device reads the cards, with the same reading book.
 */
export const LIMITS = {
  voicePerUser: 150,
  voicePerDeck: 400,
  voiceAll: 500,
  voiceMsMonth: 2.5 * 3_600_000,
  photoPerUser: 40,
  photoAll: 200,
  /** Photos kept at any time: about 200 MB of the database. */
  photosKept: 1000,
  // A whole school or office can sit behind one address.
  sandboxPerIp: 40,
  sandboxAll: 300,
  /** A code is only good together with its seat's own random id, so this is not what keeps it safe. */
  joinPerIp: 600,
  listenPerIp: 120,
};
