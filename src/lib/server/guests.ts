import 'server-only';
import { adminClient, check, serviceClient } from './backend';

/** Guest accounts (seat cards, invite links, sandboxes) all have an address under .invalid. */
export function isGuestEmail(email: string | null | undefined): boolean {
  return !!email && email.toLowerCase().endsWith('.invalid');
}

/**
 * Delete a deck with everything that hangs off it (cards, photos, members, seats and readings
 * go with their deck), then the guest accounts that only existed for it.
 * A member with a real email keeps their account.
 */
export async function deleteDeckFully(deckId: string): Promise<{ guests: number }> {
  const db = serviceClient();
  const members = check(await db.from('deck_members').select('user_id').eq('deck_id', deckId), 'members') as { user_id: string }[];
  const seats = check(await db.from('seats').select('user_id').eq('deck_id', deckId).not('user_id', 'is', null), 'seats') as { user_id: string }[];
  const userIds = [...new Set([...members.map((m) => m.user_id), ...seats.map((s) => s.user_id)])];

  check(await db.from('decks').delete().eq('id', deckId).select('id'), 'delete deck');

  const admin = adminClient();
  let guests = 0;
  for (const id of userIds) {
    const { data } = await admin.getUser({ id });
    if (!isGuestEmail(data?.user?.email)) continue;
    // A guest made for this deck belongs to no other; check anyway before deleting.
    const still = check(await db.from('deck_members').select('deck_id').eq('user_id', id).limit(1), 'other decks') as unknown[];
    if (still.length) continue;
    const { error } = await admin.deleteUser({ userId: id });
    if (!error) guests++;
  }
  return { guests };
}
