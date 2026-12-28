'use client';

import { doorbell } from '@/lib/doorbell';

/** The browser's road to the database. It rings through the app's own server, which asks Postgres for it. */
export const database = doorbell(async () => {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error('no answer');
});

/**
 * Start waking the database, if it may be asleep. Called as soon as someone reaches for the app
 * (a finger or pointer on the way to a sample deck, a sign-in page opened), so that it is up by
 * the time they press the button. The front page alone never calls it: most visits, and every
 * robot, let it sleep.
 */
export function wake(): void {
  if (process.env.KT_FAKE_BACKEND !== '1') void database.awake();
}
