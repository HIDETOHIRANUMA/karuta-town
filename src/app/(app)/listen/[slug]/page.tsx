import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/site/SiteHeader';
import { ListenDeck } from '@/components/app/ListenDeck';
import { siteMetadata } from '@/components/site/RootShell';
import { loadPublicDeck } from '@/lib/server/public-deck';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const deck = /^[0-9a-f]{16}$/.test(slug) ? await loadPublicDeck(slug).catch(() => undefined) : null;
  // No answer from the database. The page itself will say so (error.tsx), under the app's own title.
  if (deck === undefined) return {};
  // A shared deck introduces itself in the language it is written in.
  return deck ? { ...siteMetadata(deck.lang, deck.title), robots: { index: false } } : { title: 'Not found' };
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
