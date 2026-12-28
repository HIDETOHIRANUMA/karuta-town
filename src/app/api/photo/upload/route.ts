import { storage } from '@/lib/server/aws';
import { LIMITS } from '@/lib/server/env';
import { body, handle, HttpError, json, uuid } from '@/lib/server/http';
import { spend } from '@/lib/server/limits';
import { cardForPhoto, MAX_PHOTO_BYTES, photoKey } from '@/lib/server/photos';

// Step 1 of a photo: a five-minute link to upload one JPEG straight to S3.
// The browser has already resized it and dropped its location data.
export async function POST(req: Request) {
  return handle(async () => {
    const input = await body<{ cardId?: string; size?: number }>(req);
    const cardId = uuid(input.cardId, 'cardId');
    const size = Number(input.size);
    if (!Number.isInteger(size) || size < 1000 || size > MAX_PHOTO_BYTES) throw new HttpError(400, 'size');
    const { card, me } = await cardForPhoto(req, cardId);
    await spend(`user:${me}`, 'photo', LIMITS.photoPerUser);
    const key = photoKey(card.deck_id, card.id);
    return json({ key, url: await storage.uploadUrl(key, size) });
  });
}
