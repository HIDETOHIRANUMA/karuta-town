import { timingSafeEqual } from 'node:crypto';
import { check, serviceClient } from '@/lib/server/backend';
import { env } from '@/lib/server/env';
import { deleteDeckFully, sweepOrphanPhotos } from '@/lib/server/guests';
import { handle, HttpError, json } from '@/lib/server/http';

const SANDBOX_DAYS = 3;

function authorized(req: Request): boolean {
  const given = Buffer.from(req.headers.get('x-kt-cleanup') ?? '');
  const want = Buffer.from(env.cleanupSecret());
  return given.length === want.length && timingSafeEqual(given, want);
}

// Called once a day by GitHub Actions: sandbox decks older than three days go, with their
// photos and guest accounts, and so do photos that no card points at any more.
export async function POST(req: Request) {
  return handle(async () => {
    if (!authorized(req)) throw new HttpError(401, 'nope');
    const before = new Date(Date.now() - SANDBOX_DAYS * 86_400_000).toISOString();
    const decks = check(
      await serviceClient().from('decks').select('id').eq('is_sandbox', true).lt('created_at', before).limit(50),
      'decks',
    ) as { id: string }[];
    let photos = 0;
    let guests = 0;
    for (const deck of decks) {
      const r = await deleteDeckFully(deck.id);
      photos += r.photos;
      guests += r.guests;
    }
    const orphans = await sweepOrphanPhotos();
    return json({ decks: decks.length, photos, guests, orphans });
  });
}
