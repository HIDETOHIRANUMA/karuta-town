'use client';

import Link from 'next/link';
import { wake } from '@/lib/client/wake';

/** The way to the sample decks. The database starts waking up when a hand moves towards it. */
export function TryLink({ children }: { children: string }) {
  return (
    <Link className="btn btn-big" href="/try" onPointerEnter={wake} onTouchStart={wake} onFocus={wake}>
      {children}
    </Link>
  );
}
