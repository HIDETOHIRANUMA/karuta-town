'use client';

import { useState } from 'react';
import { pictureFor } from '@/components/app/CardArt';
import { useDeck } from '@/components/app/DeckProvider';
import { PictureCard, ReadingCard } from '@/components/card/Cards';
import { useT } from '@/lib/i18n/client';
import { LETTER_SETS } from '@/lib/kana';
import type { Card } from '@/lib/types';
import styles from '@/components/app/pages.module.css';
import own from './print.module.css';

const PER_SHEET = 9;

function sheets<T>(items: T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += PER_SHEET) out.push(items.slice(i, i + PER_SHEET));
  return out;
}

export default function PrintPage() {
  const t = useT();
  const { deck, cards, readings, photos, nameOf } = useDeck();
  const [kind, setKind] = useState<'both' | 'reading' | 'picture'>('both');
  const order = LETTER_SETS[deck!.letter_set];
  const approved = cards.filter((c) => c.approved_at && c.text.trim()).sort((a, b) => order.indexOf(a.letter) - order.indexOf(b.letter));
  const book = readings.map((r) => ({ surface: r.surface, reading: r.reading }));

  const reading = (c: Card) => (
    <ReadingCard key={c.id} lang={deck!.lang} letter={c.letter} text={c.text} readings={book} author={c.pen_name || nameOf(c.author_id)} face={deck!.card_face} flat />
  );
  // Only photos the owner has approved go to print.
  const printable = Object.fromEntries(Object.entries(photos).filter(([id]) => cards.find((c) => c.id === id)?.image_state === 'approved'));
  const picture = (c: Card) => {
    const pic = pictureFor(deck!, c, printable);
    return <PictureCard key={c.id} lang={deck!.lang} letter={c.letter} photoUrl={pic.photoUrl} art={pic.art} face={deck!.card_face} flat />;
  };

  return (
    <div>
      <div className={own.screen}>
        <h2 className={styles.h2}>{t('print.title')}</h2>
        <p className={styles.lede}>{t('print.lede')}</p>
        <div className={own.controls}>
          <div className={own.seg} role="radiogroup">
            {(['both', 'reading', 'picture'] as const).map((k) => (
              <button key={k} role="radio" aria-checked={kind === k} onClick={() => setKind(k)}>
                {k === 'both' ? `${t('print.reading')} + ${t('print.picture')}` : k === 'reading' ? t('print.reading') : t('print.picture')}
              </button>
            ))}
          </div>
          <button className="btn btn-solid" disabled={!approved.length} onClick={() => window.print()}>
            {t('print.go')}
          </button>
          <span className="muted">{t('print.onlyApproved')}</span>
        </div>
      </div>

      <div className={own.sheets}>
        {kind !== 'picture' &&
          sheets(approved).map((page, i) => (
            <section key={`r${i}`} className={own.sheet} aria-label={`${t('print.reading')} ${i + 1}`}>
              {page.map(reading)}
            </section>
          ))}
        {kind !== 'reading' &&
          sheets(approved).map((page, i) => (
            <section key={`p${i}`} className={own.sheet} aria-label={`${t('print.picture')} ${i + 1}`}>
              {page.map(picture)}
            </section>
          ))}
      </div>
    </div>
  );
}
