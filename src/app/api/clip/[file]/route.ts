import { clipAudio } from '@/lib/server/clips';
import { handle, HttpError, media } from '@/lib/server/http';

// A voice clip. Its name is the hash of the sounds in it, so it never changes and every
// cache on the way may keep it for good.
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  return handle(async () => {
    const key = /^([0-9a-f]{64})\.mp3$/.exec((await params).file)?.[1];
    const audio = key ? await clipAudio(key) : null;
    if (!audio) throw new HttpError(404, 'not-found');
    return media(req, audio, { 'content-type': 'audio/mpeg', 'cache-control': 'public, max-age=31536000, immutable' });
  });
}
