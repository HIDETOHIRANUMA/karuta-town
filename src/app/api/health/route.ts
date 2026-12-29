import { serviceClient } from '@/lib/server/backend';
import { json } from '@/lib/server/http';
import { laps } from '@/lib/server/laps';

// The smallest question the database can be asked. A page asks it as soon as somebody reaches for
// the app, because server and database may both be asleep (client/wake.ts).
export async function GET() {
  const { lap, header } = laps();
  const { error } = await serviceClient().from('decks').select('id', { count: 'exact', head: true });
  lap('database');
  return json({ ok: !error }, { status: error ? 503 : 200, headers: header() });
}
