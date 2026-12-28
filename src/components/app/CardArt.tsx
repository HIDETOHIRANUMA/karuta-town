'use client';

import { Art } from '@/components/art/scenes';
import { PictureCard, ReadingCard } from '@/components/card/Cards';
import { sampleSceneFor } from '@/content/sample-decks';
import type { ReadingEntry } from '@/lib/reading-book';
import type { Card, Deck } from '@/lib/types';

/** What goes on a picture card: the card's photo, or in a sandbox deck the sample paper cut. */
export function pictureFor(deck: Deck, card: Card | undefined, photos: Record<string, string>) {
  if (!card) return { photoUrl: null, art: null };
  const photoUrl = photos[card.id] && card.photo_state !== 'rejected' ? photos[card.id] : null;
  if (photoUrl) return { photoUrl, art: null };
  const scene = deck.is_sandbox ? sampleSceneFor(deck.lang, card.letter, card.text) : null;
  return { photoUrl: null, art: scene ? <Art id={scene} /> : null };
}

export function CardPair({
  deck,
  card,
  letter,
  readings,
  photos,
  now,
  emptyLabel,
  className,
}: {
  deck: Deck;
  card?: Card;
  letter: string;
  readings: ReadingEntry[];
  photos: Record<string, string>;
  now?: { start: number; end: number } | null;
  emptyLabel?: string;
  className?: string;
}) {
  const pic = pictureFor(deck, card, photos);
  return (
    <div className={className}>
      <ReadingCard
        lang={deck.lang}
        letter={letter}
        text={card?.text ?? ''}
        readings={readings}
        author={card?.pen_name}
        face={deck.card_face}
        now={now}
        emptyLabel={emptyLabel}
      />
      <PictureCard lang={deck.lang} letter={letter} photoUrl={pic.photoUrl} art={pic.art} face={deck.card_face} />
    </div>
  );
}
