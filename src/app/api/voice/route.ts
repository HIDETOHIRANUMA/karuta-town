import { check, subjectOf, userClient } from '@/lib/server/backend';
import { body, handle, HttpError, json, uuid } from '@/lib/server/http';
import { voiceDeps } from '@/lib/server/voice-deps';
import { voiceCard } from '@/lib/server/voice-pipeline';
import { MAX_CARD_TEXT } from '@/lib/card-check';
import type { Deck, Reading } from '@/lib/types';

// Voice a card for a member of its deck: the saved card, or the words being typed in the editor.
export async function POST(req: Request) {
  return handle(async () => {
    const input = await body<{ deckId?: string; cardId?: string; text?: string }>(req);
    const deckId = uuid(input.deckId, 'deckId');
    const { client, jwt } = userClient(req);

    // Row level security answers "is this person a member?": no row, no voice.
    const deck = check(
      await client.from('decks').select('id, lang, voice, pace').eq('id', deckId).maybeSingle<Pick<Deck, 'id' | 'lang' | 'voice' | 'pace'>>(),
      'deck',
    );
    let text = typeof input.text === 'string' ? input.text : null;
    if (input.cardId) {
      const card = check(
        await client.from('cards').select('id, text').eq('id', uuid(input.cardId, 'cardId')).eq('deck_id', deckId).maybeSingle<{ id: string; text: string }>(),
        'card',
      );
      text ??= card.text;
    }
    if (!text || !text.trim()) throw new HttpError(400, 'empty');
    if (text.length > MAX_CARD_TEXT[deck.lang]) throw new HttpError(400, 'too-long');

    const readings = check(await client.from('readings').select('surface, reading').eq('deck_id', deckId), 'readings') as Pick<Reading, 'surface' | 'reading'>[];
    const clip = await voiceCard(
      { text, readings, lang: deck.lang, voice: deck.voice, pace: deck.pace },
      voiceDeps({ user: subjectOf(jwt), deck: deckId, voice: deck.voice }),
    );
    return json(clip);
  });
}
