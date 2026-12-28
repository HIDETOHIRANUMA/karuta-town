import { timingSafeEqual } from 'node:crypto';
import { check, serviceClient } from '@/lib/server/backend';
import { dropOldClips } from '@/lib/server/clips';
import { env } from '@/lib/server/env';
import { deleteDeckFully } from '@/lib/server/guests';
import { handle, HttpError, json } from '@/lib/server/http';
import { dropOldCounts } from '@/lib/server/limits';
import { usageReport } from '@/lib/server/usage';

export const maxDuration = 60;

const SANDBOX_DAYS = 3;
const AT_ONCE = 10;
/** A request is cut off after sixty seconds, so this one stops well before and says if there is more to do. */
const TIME_MS = 35_000;

function authorized(req: Request): boolean {
  const given = Buffer.from(req.headers.get('x-kt-cleanup') ?? '');
  const want = Buffer.from(env.cleanupSecret());
  return given.length === want.length && timingSafeEqual(given, want);
}

// Called once a day by GitHub Actions, and again while `more` is true. Sandbox decks older than
// three days go with their photos and guest accounts; so do voice clips nobody has asked for in a
// month or two, and yesterday's counts. The answer, which the job prints, also says how much of
// the voice's share of the month is used.
export async function POST(req: Request) {
  return handle(async () => {
    if (!authorized(req)) throw new HttpError(401, 'nope');
    const stop = Date.now() + TIME_MS;
    const before = new Date(Date.now() - SANDBOX_DAYS * 86_400_000).toISOString();
    let decks = 0;
    let guests = 0;
    let more = true;
    while (more && Date.now() < stop) {
      const old = check(await serviceClient().from('decks').select('id').eq('is_sandbox', true).lt('created_at', before).limit(AT_ONCE), 'decks') as { id: string }[];
      const gone = await Promise.all(old.map((deck) => deleteDeckFully(deck.id)));
      decks += gone.length;
      guests += gone.reduce((n, deck) => n + deck.guests, 0);
      more = old.length === AT_ONCE;
    }
    return json({ more, decks, guests, clips: await dropOldClips(), counts: await dropOldCounts(), used: await usageReport() });
  });
}
