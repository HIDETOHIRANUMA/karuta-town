import { Klee_One, Shippori_Mincho_B1, Zen_Kaku_Gothic_New } from 'next/font/google';
import { fraunces } from './font-latin';

// The app's own pages show what people write, so they need the whole Japanese fonts. Those are
// served in small unicode-range slices, and a page only downloads the characters it shows. Only
// their Latin slice could be preloaded, which is not worth it.
// The front pages have fonts of their own, cut down to their texts: front-fonts/.
const mincho = Shippori_Mincho_B1({
  weight: ['500', '700', '800'],
  display: 'swap',
  preload: false,
  variable: '--font-mincho',
});

const zenKaku = Zen_Kaku_Gothic_New({
  weight: ['400', '500', '700'],
  display: 'swap',
  preload: false,
  variable: '--font-zen-kaku',
});

// Textbook-style face for class decks: children learn letter shapes from it.
const klee = Klee_One({
  weight: ['400', '600'],
  display: 'swap',
  preload: false,
  variable: '--font-klee',
});

export const appFonts = [mincho, zenKaku, klee, fraunces].map((font) => font.variable).join(' ');
