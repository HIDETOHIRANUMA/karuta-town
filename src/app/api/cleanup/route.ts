import { timingSafeEqual } from 'node:crypto';
import { check, serviceClient } from '@/lib/server/backend';
import { dropOldClips } from '@/lib/server/clips';
import { env } from '@/lib/server/env';
import { deleteDeckFully } from '@/lib/server/guests';
import { handle, HttpError, json } from '@/lib/server/http';
import { usageReport } from '@/lib/server/usage';

const SANDBOX_DAYS = 3;

function authorized(req: Request): boolean {
  const given = Buffer.from(req.headers.get('x-kt-cleanup') ?? '');
  const want = Buffer.from(env.cleanupSecret());
  return given.length === want.length && timingSafeEqual(given, want);
}

// Called once a day by GitHub Actions: sandbox decks older than three days go, with their
// photos and guest accounts, and so do voice clips from more than two months ago. The answer,
// which the job prints, also says how much of the month's free allowance is used.
export async function POST(req: Request) {
  return handle(async () => {
    if (!authorized(req)) throw new HttpError(401, 'nope');
    const before = new Date(Date.now() - SANDBOX_DAYS * 86_400_000).toISOString();
    const decks = check(
      await serviceClient().from('decks').select('id').eq('is_sandbox', true).lt('created_at', before).limit(50),
      'decks',
    ) as { id: string }[];
    let guests = 0;
    for (const deck of decks) guests += (await deleteDeckFully(deck.id)).guests;
    return json({ decks: decks.length, guests, clips: await dropOldClips(), used: await usageReport() });
  });
}
