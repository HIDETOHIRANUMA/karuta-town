import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/site/SiteHeader';
import { ListenDeck } from '@/components/app/ListenDeck';
import { loadPublicDeck } from '@/lib/server/public-deck';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const deck = /^[0-9a-f]{16}$/.test(slug) ? await loadPublicDeck(slug) : null;
  return deck ? { title: deck.title, robots: { index: false } } : { title: 'Not found' };
}

export default async function ListenPage({ params }: Props) {
  const { slug } = await params;
  if (!/^[0-9a-f]{16}$/.test(slug)) notFound();
  const deck = await loadPublicDeck(slug);
  if (!deck) notFound();
  return (
    <>
      <SiteHeader />
      <ListenDeck deck={deck} />
    </>
  );
}
