import 'server-only';
import { adminClient, check, serviceClient } from './backend';
import { storage } from './aws';

/** Guest accounts (seat cards, invite links, sandboxes) all have an address under .invalid. */
export function isGuestEmail(email: string | null | undefined): boolean {
  return !!email && email.toLowerCase().endsWith('.invalid');
}

/**
 * Delete a deck with everything that hangs off it: its photos in S3, the deck (cards,
 * members, seats and readings go with it), then the guest accounts that only existed for it.
 * A member with a real email keeps their account.
 */
export async function deleteDeckFully(deckId: string): Promise<{ photos: number; guests: number }> {
  const db = serviceClient();
  const members = check(await db.from('deck_members').select('user_id').eq('deck_id', deckId), 'members') as { user_id: string }[];
  const seats = check(await db.from('seats').select('user_id').eq('deck_id', deckId).not('user_id', 'is', null), 'seats') as { user_id: string }[];
  const userIds = [...new Set([...members.map((m) => m.user_id), ...seats.map((s) => s.user_id)])];

  const photos = await storage.removePrefix(`decks/${deckId}/`);
  check(await db.from('decks').delete().eq('id', deckId).select('id'), 'delete deck');

  const admin = adminClient();
  let guests = 0;
  for (const id of userIds) {
    const { data } = await admin.getUser({ id });
    if (!isGuestEmail(data?.user?.email)) continue;
    // A guest made for this deck belongs to no other; check anyway before deleting.
    const { data: still } = await db.from('deck_members').select('deck_id').eq('user_id', id).limit(1);
    if (still?.length) continue;
    const { error } = await admin.deleteUser({ userId: id });
    if (!error) guests++;
  }
  return { photos, guests };
}

/** Photos no card points at any more (a card let go, a replaced photo, an upload never checked). */
export async function sweepOrphanPhotos(olderThanMs = 6 * 3_600_000): Promise<number> {
  const db = serviceClient();
  const used = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const page = check(
      await db.from('cards').select('image_key').not('image_key', 'is', null).order('id').range(from, from + 999),
      'cards',
    ) as { image_key: string }[];
    page.forEach((c) => used.add(c.image_key));
    if (page.length < 1000) break;
  }
  const cutoff = Date.now() - olderThanMs;
  const orphans: string[] = [];
  for await (const o of storage.list('decks/')) {
    if (!used.has(o.key) && o.modified.getTime() < cutoff) orphans.push(o.key);
  }
  return orphans.length ? storage.removeMany(orphans) : 0;
}
