import { Fraunces, Klee_One, Shippori_Mincho_B1, Zen_Kaku_Gothic_New } from 'next/font/google';

// Japanese faces are served in small unicode-range slices, so a page only downloads the
// characters it shows. Only their Latin slice could be preloaded, which is not worth it.
export const mincho = Shippori_Mincho_B1({
  weight: ['500', '700', '800'],
  display: 'swap',
  preload: false,
  variable: '--font-mincho',
});

export const zenKaku = Zen_Kaku_Gothic_New({
  weight: ['400', '500', '700'],
  display: 'swap',
  preload: false,
  variable: '--font-zen-kaku',
});

// Textbook-style face for class decks: children learn letter shapes from it.
export const klee = Klee_One({
  weight: ['400', '600'],
  display: 'swap',
  preload: false,
  variable: '--font-klee',
});

export const fraunces = Fraunces({
  subsets: ['latin'],
  axes: ['opsz'],
  display: 'swap',
  variable: '--font-fraunces',
});

export const fontVariables = [mincho.variable, zenKaku.variable, klee.variable, fraunces.variable].join(' ');
