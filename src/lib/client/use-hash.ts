'use client';

import { useSyncExternalStore } from 'react';

/** A second code opened in the same tab changes only this part of the address. */
function onChange(changed: () => void) {
  window.addEventListener('hashchange', changed);
  return () => window.removeEventListener('hashchange', changed);
}

/**
 * The part of the address after #, without the #. Null while rendering on the server and during
 * hydration, so the first client render matches the server HTML. Codes travel after the #
 * because browsers never send that part to a server.
 */
export function useHash(): string | null {
  return useSyncExternalStore(onChange, () => window.location.hash.slice(1), () => null);
}
