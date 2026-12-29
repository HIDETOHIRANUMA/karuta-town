'use client';

import { doorbell, type Note } from '@/lib/doorbell';

const KEY = 'karuta-town:answered';

/** Kept for this tab: the links into the app load a new page, which would have to ring again. */
const tab: Note = {
  read() {
    try {
      return Number(sessionStorage.getItem(KEY)) || -Infinity;
    } catch {
      return -Infinity;
    }
  },
  write(at) {
    try {
      sessionStorage.setItem(KEY, String(at));
    } catch {
      // The page remembers it for as long as it is open.
    }
  },
};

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
}, tab);

/**
 * Start waking both, if they may be asleep. Called as soon as there is somebody (a mouse moves or a
 * finger touches the front page, a sign-in page is opened), so that they are up by the time a button
 * is pressed. A front page that is only loaded, by a robot for instance, lets them sleep.
 */
export function wake(): void {
  if (process.env.KT_FAKE_BACKEND !== '1') void database.awake();
}
