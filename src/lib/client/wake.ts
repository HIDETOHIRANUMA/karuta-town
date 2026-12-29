'use client';

import { doorbell } from '@/lib/doorbell';

/**
 * The browser's road to the database. After a quiet spell the app's own server is asleep as well,
 * so both are rung at the same moment: the backend is asked who is signed in (nobody, usually; the
 * answer doesn't matter), while the server starts and asks Postgres its own small question. One
 * after the other they took six seconds, side by side a little over four.
 */
export const database = doorbell(async () => {
  void fetch(`${process.env.AMPLIFY_BACKEND_URL}/auth/get-session`, { headers: { apikey: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '' } }).catch(() => {});
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error('no answer');
});

/**
 * Start waking the database, if it may be asleep. Called as soon as someone reaches for the app
 * (the front page scrolled or tapped, a pointer on the way to a sample deck, a sign-in page
 * opened), so that it is up by the time they press the button. A front page that is only loaded,
 * by a robot or for a glance, lets it sleep.
 */
export function wake(): void {
  if (process.env.KT_FAKE_BACKEND !== '1') void database.awake();
}
