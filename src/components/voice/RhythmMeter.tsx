'use client';

import { checkCard } from '@/lib/card-check';
import { useT } from '@/lib/i18n/client';
import type { Lang } from '@/lib/reading-book';
import styles from './voice.module.css';

const TARGET = [5, 7, 5];

/** Dots for each beat of each phrase, so a child can see the 5・7・5 without counting. */
export function RhythmMeter({ lang, letter, text, yomi, heard }: { lang: Lang; letter: string; text: string; yomi?: string; heard?: string | null }) {
  const t = useT();
  const check = checkCard({ lang, letter, text, yomi, heard });
  const groups = lang === 'ja' ? check.rhythm?.groups ?? [] : check.syllables ?? [];
  if (!groups.length) return null;
  const isClassic = lang === 'ja' ? check.rhythm?.shape === 'five-seven-five' || check.rhythm?.shape === 'seven-five' : groups.length === 3 && groups.every((g, i) => Math.abs(g - TARGET[i]) <= 1);
  return (
    <div className={styles.meter}>
      <span>{lang === 'ja' ? t('rhythm.label') : t('rhythm.syllables')}</span>
      {groups.map((n, i) => (
        <span key={i} style={{ display: 'contents' }}>
          {i > 0 ? <span className={styles.sep} /> : null}
          <span className={styles.dots} aria-hidden>
            {Array.from({ length: Math.min(n, 14) }, (_, k) => (
              <i key={k} className={groups.length === 3 && k >= (TARGET[i] ?? 99) ? styles.over : undefined} />
            ))}
          </span>
        </span>
      ))}
      <span className={[styles.meterLabel, isClassic ? styles.shapeOk : ''].join(' ')}>{groups.join(' · ')}</span>
    </div>
  );
}
