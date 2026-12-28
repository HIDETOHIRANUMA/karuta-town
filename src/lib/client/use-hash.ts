'use client';

import { useSyncExternalStore } from 'react';

const never = () => () => {};

/**
 * The part of the address after #, without the #. Null while rendering on the server and during
 * hydration, so the first client render matches the server HTML. Codes travel after the #
 * because browsers never send that part to a server.
 */
export function useHash(): string | null {
  return useSyncExternalStore(never, () => window.location.hash.slice(1), () => null);
}
