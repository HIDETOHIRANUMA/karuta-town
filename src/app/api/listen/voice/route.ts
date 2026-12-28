import { check, serviceClient } from '@/lib/server/backend';
import { body, clientAddress, handle, HttpError, json, uuid } from '@/lib/server/http';
import { hashSubject } from '@/lib/server/limits';
import { voiceDeps } from '@/lib/server/voice-deps';
import { voiceCard } from '@/lib/server/voice-pipeline';
import type { Deck, Reading } from '@/lib/types';

// The public listening page: an approved card of a deck its owner made public.
export async function POST(req: Request) {
  return handle(async () => {
    const input = await body<{ slug?: string; cardId?: string }>(req);
    if (typeof input.slug !== 'string' || !/^[0-9a-f]{16}$/.test(input.slug)) throw new HttpError(400, 'bad-input');
    const db = serviceClient();
    const deck = check(
      await db.from('decks').select('id, lang, voice, pace').eq('share_slug', input.slug).eq('is_public', true).maybeSingle<Pick<Deck, 'id' | 'lang' | 'voice' | 'pace'>>(),
      'deck',
    );
    const card = check(
      await db
        .from('cards')
        .select('id, text')
        .eq('id', uuid(input.cardId, 'cardId'))
        .eq('deck_id', deck.id)
        .not('approved_at', 'is', null)
        .maybeSingle<{ id: string; text: string }>(),
      'card',
    );
    const readings = check(await db.from('readings').select('surface, reading').eq('deck_id', deck.id), 'readings') as Pick<Reading, 'surface' | 'reading'>[];
    const clip = await voiceCard(
      { text: card.text, readings, lang: deck.lang, voice: deck.voice, pace: deck.pace },
      voiceDeps({ deck: deck.id, ip: hashSubject(clientAddress(req)), voice: deck.voice }),
    );
    return json(clip);
  });
}
