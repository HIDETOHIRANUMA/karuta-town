import { notFound } from 'next/navigation';
import { PaperDefs } from '@/components/art/PaperDefs';
import { Art } from '@/components/art/scenes';
import { PictureCard, ReadingCard } from '@/components/card/Cards';
import { KAZAHARA, MAPLE_HOLLOW } from '@/content/sample-decks';

// A design check of every card in both sample decks. Not served in production.
export default async function Preview(props: PageProps<'/preview'>) {
  if (process.env.NODE_ENV === 'production' && !process.env.KT_PREVIEW) notFound();
  const sp = await props.searchParams;
  const deck = sp.deck === 'en' ? MAPLE_HOLLOW : KAZAHARA;
  const lesson = sp.fixed ? [deck.lesson] : [];
  return (
    <main style={{ padding: 32, display: 'grid', gridTemplateColumns: 'repeat(6, 200px)', gap: 24 }}>
      <PaperDefs />
      {deck.cards.map((c) => (
        <div key={c.letter} style={{ display: 'contents' }}>
          <PictureCard lang={deck.lang} letter={c.letter} art={<Art id={c.scene} />} />
          <ReadingCard lang={deck.lang} letter={c.letter} text={c.text} readings={[...deck.readings, ...lesson]} author={c.penName} />
        </div>
      ))}
    </main>
  );
}
