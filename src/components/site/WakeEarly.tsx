'use client';

import { useEffect } from 'react';
import { wake } from '@/lib/client/wake';

const SIGNS = ['pointermove', 'pointerdown', 'touchstart', 'scroll', 'keydown'] as const;

/** The mouse moves, a finger touches, the page scrolls: a person is here, and a sample deck is one tap away. */
export function WakeEarly() {
  useEffect(() => {
    const stop = () => SIGNS.forEach((sign) => window.removeEventListener(sign, go));
    function go() {
      stop();
      wake();
    }
    SIGNS.forEach((sign) => window.addEventListener(sign, go, { passive: true }));
    return stop;
  }, []);
  return null;
}
