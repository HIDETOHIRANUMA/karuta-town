import { serviceClient } from '@/lib/server/backend';
import { json } from '@/lib/server/http';

// A daily visit from GitHub Actions keeps the free-plan backend from pausing after a quiet week.
export async function GET() {
  const { error } = await serviceClient().from('decks').select('id', { count: 'exact', head: true });
  return json({ ok: !error }, { status: error ? 503 : 200 });
}
