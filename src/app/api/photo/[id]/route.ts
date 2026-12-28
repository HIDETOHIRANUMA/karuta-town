import { handle, HttpError, media, uuid } from '@/lib/server/http';
import { photoBytes, photoLinkHolds } from '@/lib/server/photos';

// One photo, for whoever holds a link the server signed (see photoLink).
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const id = uuid((await params).id);
    const query = new URL(req.url).searchParams;
    if (!photoLinkHolds(id, Number(query.get('until')), query.get('sig') ?? '')) throw new HttpError(403, 'old-link');
    const jpeg = await photoBytes(id);
    if (!jpeg) throw new HttpError(404, 'not-found');
    return media(req, jpeg, { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=7200' });
  });
}
