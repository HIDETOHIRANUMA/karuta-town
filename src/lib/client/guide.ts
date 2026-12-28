'use client';

import { useSyncExternalStore } from 'react';

/** What the visitor of a sandbox deck has done that the deck itself doesn't show. */
export type Mark = 'heard' | 'played' | 'closed';

// Kept for this tab, and in memory where the browser keeps nothing.
const memory = new Map<string, string>();
const listeners = new Set<() => void>();
const key = (deckId: string) => `kt_guide_${deckId}`;

function read(deckId: string): string {
  try {
    return sessionStorage.getItem(key(deckId)) ?? memory.get(deckId) ?? '';
  } catch {
    return memory.get(deckId) ?? '';
  }
}

export function mark(deckId: string, what: Mark): void {
  const now = read(deckId);
  if (now.split(' ').includes(what)) return;
  const next = `${now} ${what}`.trim();
  memory.set(deckId, next);
  try {
    sessionStorage.setItem(key(deckId), next);
  } catch {
    // Memory has it.
  }
  listeners.forEach((tell) => tell());
}

function subscribe(tell: () => void): () => void {
  listeners.add(tell);
  return () => listeners.delete(tell);
}

export function useMarks(deckId: string): Set<Mark> {
  const all = useSyncExternalStore(
    subscribe,
    () => read(deckId),
    () => '',
  );
  return new Set(all.split(' ') as Mark[]);
}
