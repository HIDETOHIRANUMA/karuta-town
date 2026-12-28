import { MAX_CARD_TEXT } from '@/lib/card-check';
import { check, subjectOf, userClient } from '@/lib/server/backend';
import { clipStore } from '@/lib/server/clips';
import { body, handle, HttpError, json, uuid } from '@/lib/server/http';
import { voiceCard } from '@/lib/server/voice';
import type { Deck, Reading } from '@/lib/types';

export const maxDuration = 60;

// Voice a card for a member of its deck: the saved card, or the words being typed in the editor.
export async function POST(req: Request) {
  return handle(async () => {
    const input = await body<{ deckId?: string; cardId?: string; text?: string; yomi?: string }>(req);
    const deckId = uuid(input.deckId, 'deckId');
    const { client, jwt } = userClient(req);

    // Row level security answers "is this person a member?": no row, no voice.
    const deck = check(
      await client.from('decks').select('id, lang, voice, pace').eq('id', deckId).maybeSingle<Pick<Deck, 'id' | 'lang' | 'voice' | 'pace'>>(),
      'deck',
    );
    let text = typeof input.text === 'string' ? input.text : null;
    let yomi = typeof input.yomi === 'string' ? input.yomi : '';
    if (input.cardId) {
      const card = check(
        await client.from('cards').select('id, text, yomi').eq('id', uuid(input.cardId, 'cardId')).eq('deck_id', deckId).maybeSingle<{ id: string; text: string; yomi: string }>(),
        'card',
      );
      text = card.text;
      yomi = card.yomi;
    }
    if (!text || !text.trim()) throw new HttpError(400, 'empty');
    if (text.length > MAX_CARD_TEXT[deck.lang] || yomi.length > MAX_CARD_TEXT.ja) throw new HttpError(400, 'too-long');

    const readings = check(await client.from('readings').select('surface, reading').eq('deck_id', deckId), 'readings') as Pick<Reading, 'surface' | 'reading'>[];
    return json(await voiceCard({ text, yomi, readings, lang: deck.lang }, { voice: deck.voice, pace: deck.pace }, clipStore({ user: subjectOf(jwt), deck: deckId })));
  });
}
