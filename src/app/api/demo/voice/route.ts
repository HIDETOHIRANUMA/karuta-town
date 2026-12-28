import { SAMPLE_DECKS } from '@/content/sample-decks';
import { MAX_CARD_TEXT } from '@/lib/card-check';
import { isValidReading, isValidSurface, type ReadingEntry } from '@/lib/reading-book';
import { clipStore } from '@/lib/server/clips';
import { body, clientAddress, handle, HttpError, json } from '@/lib/server/http';
import { hashSubject } from '@/lib/server/limits';
import { voiceCard } from '@/lib/server/voice';

export const maxDuration = 60;

/** With the stand-in backend (KT_FAKE_BACKEND=1) the pages voice their own cards here too. */
const standIn = process.env.KT_FAKE_BACKEND === '1';

// The front page's card, read with whatever spelling the visitor teaches it. The words are
// always the sample card's own: this is not a voice for anything else.
export async function POST(req: Request) {
  return handle(async () => {
    const input = await body<{ deck?: string; readings?: ReadingEntry[]; card?: { text: string; yomi?: string; voice?: string; pace?: 'normal' | 'slow' } }>(req);
    const deck = SAMPLE_DECKS[input.deck as keyof typeof SAMPLE_DECKS];
    if (!deck) throw new HttpError(400, 'bad-input');
    const readings = Array.isArray(input.readings) ? input.readings : [];
    const sound = readings.length <= (standIn ? 200 : 6) && readings.every((r) => typeof r?.surface === 'string' && typeof r?.reading === 'string' && isValidSurface(r.surface) && isValidReading(deck.lang, r.reading));
    if (!sound) throw new HttpError(400, 'bad-reading');
    const card = (standIn && input.card) || { text: deck.cards[0].text };
    if (card.text.length > MAX_CARD_TEXT[deck.lang]) throw new HttpError(400, 'too-long');
    return json(
      await voiceCard({ text: card.text, yomi: card.yomi, readings, lang: deck.lang }, { voice: card.voice ?? deck.voice, pace: card.pace ?? 'slow' }, clipStore({ ip: hashSubject(clientAddress(req)) })),
    );
  });
}
