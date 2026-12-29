'use client';

import { useEffect } from 'react';
import { wake } from '@/lib/client/wake';

const SIGNS = ['scroll', 'pointerdown', 'keydown'] as const;

/** Someone scrolls, taps or types: a person is here, and a sample deck is one tap away. */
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
