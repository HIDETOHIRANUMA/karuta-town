import { Klee_One } from 'next/font/google';

// Textbook-style face for class decks: children learn letter shapes from it. Only the app needs
// it, so the front pages don't wait for its style sheet.
export const klee = Klee_One({
  weight: ['400', '600'],
  display: 'swap',
  preload: false,
  variable: '--font-klee',
});
