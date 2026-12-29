import type { ComponentProps } from 'react';

/**
 * A link from a static page into the app, and a plain one. The app has another root layout, so the
 * browser opens a new document for it anyway. next/link would fetch parts of that page ahead, which
 * starts the sleeping server whenever anybody, or any robot, loads the front page.
 */
export function AppLink(props: ComponentProps<'a'> & { href: '/try' | '/login' | '/decks/new' }) {
  return <a {...props} />;
}
