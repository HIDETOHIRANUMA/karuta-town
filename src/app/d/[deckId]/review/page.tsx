'use client';

import Link from 'next/link';
import { useState } from 'react';
import { pictureFor } from '@/components/app/CardArt';
import { useDeck } from '@/components/app/DeckProvider';
import { PictureCard, ReadingCard } from '@/components/card/Cards';
import { playSfx } from '@/lib/client/sfx';
import { errorText, useApi } from '@/lib/client/use-api';
import { useT } from '@/lib/i18n/client';
import { LETTER_SETS } from '@/lib/kana';
import type { Card } from '@/lib/types';
import styles from '@/components/app/pages.module.css';
import own from './review.module.css';

export default function ReviewPage() {
  const t = useT();
  const api = useApi();
  const { deckId, deck, cards, readings, photos, isOwner, nameOf, refresh } = useDeck();
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [stamped, setStamped] = useState<string | null>(null);
  if (!isOwner) return <p className="muted">{t('error.notMember')}</p>;

  const order = LETTER_SETS[deck!.letter_set];
  const waiting = cards
    .filter((c) => (c.text.trim() && !c.approved_at) || c.image_state === 'ready' || c.image_state === 'flagged')
    .sort((a, b) => order.indexOf(a.letter) - order.indexOf(b.letter));
  const book = readings.map((r) => ({ surface: r.surface, reading: r.reading }));

  async function act(card: Card, fn: () => Promise<void>, stamp = false) {
    setBusy(card.id);
    setProblem(null);
    try {
      await fn();
      if (stamp) {
        // The owner's seal lands on the card before it leaves the list.
        setStamped(card.id);
        playSfx('approve');
        await new Promise((r) => setTimeout(r, 900));
        setStamped(null);
      }
      await refresh();
    } catch (e) {
      setProblem(errorText(t, e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <h2 className={styles.h2}>{t('review.title')}</h2>
      <p className={styles.lede}>{t('review.lede')}</p>
      {problem && <p className={styles.problem}>{problem}</p>}
      {waiting.length === 0 ? (
        <p className="muted">{t('review.none')}</p>
      ) : (
        <ul className={own.list}>
          {waiting.map((c) => {
            const pic = pictureFor(deck!, c, photos);
            const photoWaiting = c.image_state === 'ready' || c.image_state === 'flagged';
            return (
              <li key={c.id} className={`panel ${own.item}`}>
                <div className={own.cards}>
                  {stamped === c.id && (
                    <span className={own.seal} aria-hidden>
                      {deck!.lang === 'ja' ? '可' : 'OK'}
                    </span>
                  )}
                  <ReadingCard lang={deck!.lang} letter={c.letter} text={c.text} readings={book} author={c.pen_name || nameOf(c.author_id)} face={deck!.card_face} emptyLabel={c.letter} />
                  <PictureCard lang={deck!.lang} letter={c.letter} photoUrl={pic.photoUrl} art={pic.art} face={deck!.card_face} />
                </div>
                <div className={own.side}>
                  <p className={own.by}>{t('card.writtenBy', { name: nameOf(c.author_id) })}</p>
                  {c.image_state === 'flagged' && (
                    <p className={own.flag}>{t('review.flagged', { labels: c.image_labels.join(', ') || '—' })}</p>
                  )}
                  <div className={own.buttons}>
                    {c.text.trim() && !c.approved_at && (
                      <button className="btn btn-solid" disabled={busy === c.id} onClick={() => act(c, () => api.approveCard(c.id, true), true)}>
                        {t('review.approve')}
                      </button>
                    )}
                    {photoWaiting && (
                      <>
                        <button className="btn btn-ink btn-small" disabled={busy === c.id} onClick={() => act(c, () => api.decidePhoto(c.id, true))}>
                          {t('review.photoOk')}
                        </button>
                        <button className="btn btn-small" disabled={busy === c.id} onClick={() => act(c, () => api.decidePhoto(c.id, false))}>
                          {t('review.photoNo')}
                        </button>
                      </>
                    )}
                    <Link className="btn btn-quiet btn-small" href={`/d/${deckId}/c/${encodeURIComponent(c.letter)}`}>
                      {t('deck.edit')}
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
