import type { ReactNode } from 'react';
import { DeckFrame } from '@/components/app/DeckFrame';
import { DeckProvider } from '@/components/app/DeckProvider';

export default async function DeckLayout({ children, params }: { children: ReactNode; params: Promise<{ deckId: string }> }) {
  const { deckId } = await params;
  return (
    <DeckProvider deckId={deckId}>
      <DeckFrame>{children}</DeckFrame>
    </DeckProvider>
  );
}
