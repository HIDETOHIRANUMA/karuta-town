'use client';

import { chartPosition } from '@/lib/gojuon';
import { useT } from '@/lib/i18n/client';
import type { LetterState } from '@/lib/types';
import styles from './board.module.css';

export type BoardEntry = { state: LetterState; name?: string; mine?: boolean };

type Props = {
  letters: readonly string[];
  entries: Record<string, BoardEntry | undefined>;
  selected?: string | null;
  busy?: string | null;
  onPick?: (letter: string) => void;
  legend?: boolean;
  missingStrip?: boolean;
  compact?: boolean;
};

export function ClaimBoard({ letters, entries, selected, busy, onPick, legend = true, missingStrip = true, compact }: Props) {
  const t = useT();
  const isKana = letters.length === 44;
  const open = letters.filter((l) => !entries[l] || entries[l]!.state === 'open');

  return (
    <div>
      <div className={[styles.board, isKana ? styles.kana : styles.alpha, compact ? styles.compact : ''].join(' ')} role="grid">
        {letters.map((letter) => {
          const e = entries[letter];
          const state = e?.state ?? 'open';
          const pos = isKana ? chartPosition(letter) : null;
          const label =
            state === 'open'
              ? t('board.claimThis', { letter })
              : `${letter}: ${e?.mine ? t('board.yours') : e?.name ?? ''}, ${t(`board.legend.${state}`)}`;
          return (
            <button
              key={letter}
              type="button"
              role="gridcell"
              aria-label={label}
              aria-selected={selected === letter}
              className={[
                styles.tile,
                styles[state],
                e?.mine ? styles.mine : '',
                selected === letter ? styles.selected : '',
                busy === letter ? styles.busy : '',
              ].join(' ')}
              style={pos ? ({ '--g': pos.g, '--v': pos.v } as React.CSSProperties) : undefined}
              onClick={() => onPick?.(letter)}
            >
              <span className={styles.k}>{letter}</span>
              {state !== 'open' ? <span className={styles.n}>{e?.mine ? t('board.yours') : e?.name}</span> : null}
            </button>
          );
        })}
      </div>

      {missingStrip && open.length > 0 ? (
        <div className={styles.missing}>
          <span>{t('board.stillOpen')}</span>
          {open.map((l) => (
            <button key={l} type="button" onClick={() => onPick?.(l)} aria-label={t('board.claimThis', { letter: l })}>
              {l}
            </button>
          ))}
        </div>
      ) : null}

      {legend ? (
        <div className={styles.legend} aria-hidden>
          <span>
            <i className={styles.lOpen} />
            {t('board.legend.open')}
          </span>
          <span>
            <i />
            {t('board.legend.written')}
          </span>
          <span>
            <i className={styles.lApproved} />
            {t('board.legend.approved')}
          </span>
          <span>
            <i className={styles.lMine} />
            {t('board.yours')}
          </span>
        </div>
      ) : null}
    </div>
  );
}
