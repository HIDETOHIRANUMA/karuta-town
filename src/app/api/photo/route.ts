import { cleanJpeg, MAX_PHOTO_BYTES } from '@/lib/jpeg';
import { LIMITS } from '@/lib/server/env';
import { handle, HttpError, json, uuid } from '@/lib/server/http';
import { spend } from '@/lib/server/limits';
import { cardForPhoto, savePhoto } from '@/lib/server/photos';

// A photo for a card. The browser has already made it small and left the camera's notes
// (place, time, device) behind; the server does not take its word for it.
export async function POST(req: Request) {
  return handle(async () => {
    const cardId = uuid(new URL(req.url).searchParams.get('card'), 'card');
    if (Number(req.headers.get('content-length')) > MAX_PHOTO_BYTES) throw new HttpError(400, 'too-big');
    const { card, me } = await cardForPhoto(req, cardId);
    const file = new Uint8Array(await req.arrayBuffer());
    if (file.length > MAX_PHOTO_BYTES) throw new HttpError(400, 'too-big');
    const picture = cleanJpeg(file);
    if (!picture) throw new HttpError(400, 'not-a-photo');
    await spend(`user:${me}`, 'photo', LIMITS.photoPerUser);
    await spend('all', 'photo', LIMITS.photoAll);
    return json({ photoId: await savePhoto(card.id, picture.bytes), state: 'waiting' });
  });
}
