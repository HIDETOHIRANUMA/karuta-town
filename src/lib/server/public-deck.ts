import 'server-only';
import { cache } from 'react';
import { KAZAMINE, MAPLE_HOLLOW } from '@/content/sample-decks';
import type { CardFace } from '@/lib/types';
import { check, found, serviceClient } from './backend';
import { photoLink } from './photos';

export type PublicCard = { id: string; letter: string; text: string; penName: string | null; photoUrl: string | null };
export type PublicDeck = {
  slug: string;
  title: string;
  place: string;
  lang: 'ja' | 'en';
  face: CardFace;
  sandbox: boolean;
  authors: number;
  readings: { surface: string; reading: string }[];
  cards: PublicCard[];
};

/** A public deck as the listening page shows it: approved cards only, no user ids. Its title and its page share one load. */
export const loadPublicDeck = cache(async (slug: string): Promise<PublicDeck | null> => {
  if (process.env.KT_FAKE_BACKEND === '1') return fakePublicDeck(slug);
  const db = serviceClient();
  const deck = found(
    await db
      .from('decks')
      .select('id, title, place, lang, card_face, is_sandbox')
      .eq('share_slug', slug)
      .eq('is_public', true)
      .maybeSingle<{ id: string; title: string; place: string; lang: 'ja' | 'en'; card_face: CardFace; is_sandbox: boolean }>(),
    'deck',
  );
  if (!deck) return null;
  const [cards, readings] = await Promise.all([
    db.from('cards').select('id, letter, text, pen_name, author_id, photo_id, photo_state').eq('deck_id', deck.id).not('approved_at', 'is', null),
    db.from('readings').select('surface, reading').eq('deck_id', deck.id),
  ]);
  const rows = check(cards, 'cards') as { id: string; letter: string; text: string; pen_name: string | null; author_id: string; photo_id: string | null; photo_state: string }[];
  const out: PublicCard[] = rows.map((c) => ({
    id: c.id,
    letter: c.letter,
    text: c.text,
    penName: c.pen_name,
    photoUrl: c.photo_id && c.photo_state === 'approved' ? photoLink(c.photo_id) : null,
  }));
  return {
    slug,
    title: deck.title,
    place: deck.place,
    lang: deck.lang,
    face: deck.card_face,
    sandbox: deck.is_sandbox,
    // By the names on the cards: one account may have written them down for several people.
    authors: new Set(rows.map((c) => `${c.author_id} ${c.pen_name ?? ''}`)).size,
    readings: check(readings, 'readings') as PublicDeck['readings'],
    cards: out,
  };
});

/** Design-time stand-in: the two sample towns at fixed slugs. */
function fakePublicDeck(slug: string): PublicDeck | null {
  const sample = slug === '00000000000000aa' ? KAZAMINE : slug === '00000000000000bb' ? MAPLE_HOLLOW : null;
  if (!sample) return null;
  return {
    slug,
    title: sample.title,
    place: sample.place,
    lang: sample.lang,
    face: 'mincho',
    sandbox: true,
    authors: sample.cards.length,
    readings: [...sample.readings, { surface: sample.lesson.surface, reading: sample.lesson.reading }],
    cards: sample.cards.map((c, i) => ({ id: `${sample.key}-${i}`, letter: c.letter, text: c.text, penName: c.penName, photoUrl: null })),
  };
}
