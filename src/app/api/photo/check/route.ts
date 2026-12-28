import { moderation, storage } from '@/lib/server/aws';
import { check, serviceClient } from '@/lib/server/backend';
import { LIMITS } from '@/lib/server/env';
import { body, handle, HttpError, json, uuid } from '@/lib/server/http';
import { spend, thisMonth } from '@/lib/server/limits';
import { cardForPhoto, isPhotoKeyOf, MAX_PHOTO_BYTES } from '@/lib/server/photos';

// Step 2 of a photo: check what was uploaded, run Rekognition on it, and attach it to the card.
// A photo with any finding waits for the deck's owner ("flagged"); the rest are "ready",
// and still need the owner's approval before they are printed or shared.
export async function POST(req: Request) {
  return handle(async () => {
    const input = await body<{ cardId?: string; key?: string }>(req);
    const cardId = uuid(input.cardId, 'cardId');
    const { card, me } = await cardForPhoto(req, cardId);
    const key = String(input.key ?? '');
    if (!isPhotoKeyOf(key, card.deck_id, card.id)) throw new HttpError(400, 'bad-key');
    // Asked again about a photo that is already checked: answer from the card, without Rekognition.
    if (card.image_key === key && card.image_state !== 'checking') return json({ state: card.image_state, labels: card.image_labels ?? [] });

    const head = await storage.head(key);
    if (!head) throw new HttpError(400, 'not-uploaded');
    if (head.size > MAX_PHOTO_BYTES || head.type !== 'image/jpeg') {
      await storage.remove(key);
      throw new HttpError(400, 'not-a-photo');
    }

    await spend(`check:${me}`, 'photo', LIMITS.photoChecksPerUser);
    await spend('all', 'photo', LIMITS.photoChecksAll);
    await spend('all', 'photo', LIMITS.photoChecksMonth, thisMonth());

    const db = serviceClient();
    check(await db.from('cards').update({ image_state: 'checking' }).eq('id', card.id).select('id').maybeSingle(), 'card');
    let labels: string[];
    try {
      labels = await moderation.check(key);
    } catch (e) {
      // An image Rekognition can't read is not attached.
      await storage.remove(key);
      await db.from('cards').update({ image_state: card.image_key ? card.image_state : 'none' }).eq('id', card.id);
      throw new HttpError(400, 'unreadable', e instanceof Error ? e.message : undefined);
    }
    const state = labels.length ? 'flagged' : 'ready';
    check(await db.from('cards').update({ image_key: key, image_state: state, image_labels: labels }).eq('id', card.id).select('id').maybeSingle(), 'card');
    if (card.image_key && card.image_key !== key) await storage.remove(card.image_key).catch(() => {});
    return json({ state, labels });
  });
}
