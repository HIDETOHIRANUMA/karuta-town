import { serviceClient } from '@/lib/server/backend';
import { json } from '@/lib/server/http';

// The smallest question the database can be asked. A page asks it when a hand moves towards a
// button that needs the database, which may be asleep (client/wake.ts).
export async function GET() {
  const { error } = await serviceClient().from('decks').select('id', { count: 'exact', head: true });
  return json({ ok: !error }, { status: error ? 503 : 200 });
}
