'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CardPair } from '@/components/app/CardArt';
import { useDeck } from '@/components/app/DeckProvider';
import { ClaimBoard, type BoardEntry } from '@/components/board/ClaimBoard';
import { ReadingCard } from '@/components/card/Cards';
import { playSfx } from '@/lib/client/sfx';
import { errorText, useApi } from '@/lib/client/use-api';
import { useT } from '@/lib/i18n/client';
import { LETTER_SETS } from '@/lib/kana';
import { letterState } from '@/lib/types';
import styles from '@/components/app/pages.module.css';

export function BoardPage() {
  const t = useT();
  const api = useApi();
  const router = useRouter();
  const { deckId, deck, me, cards, members, readings, photos, isOwner, nameOf, setCard, refresh } = useDeck();
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const letters = LETTER_SETS[deck!.letter_set];
  const byLetter = useMemo(() => new Map(cards.map((c) => [c.letter, c])), [cards]);
  const entries = useMemo(() => {
    const out: Record<string, BoardEntry> = {};
    for (const c of cards) out[c.letter] = { state: letterState(c), name: c.pen_name || nameOf(c.author_id), mine: c.author_id === me?.id };
    return out;
  }, [cards, me, nameOf]);
  const mine = cards.filter((c) => c.author_id === me?.id).sort((a, b) => letters.indexOf(a.letter) - letters.indexOf(b.letter));
  const openCount = letters.filter((l) => !byLetter.has(l)).length;
  const book = readings.map((r) => ({ surface: r.surface, reading: r.reading }));
  const sel = selected ? byLetter.get(selected) : undefined;
  const panel = useRef<HTMLDivElement>(null);

  // On a phone the panel opens below the squares: bring it onto the screen, button and all.
  useEffect(() => {
    if (!selected) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    panel.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, [selected]);

  async function claim(letter: string) {
    setBusy(letter);
    setProblem(null);
    try {
      const card = await api.claim(deckId, letter);
      setCard(card);
      playSfx('claim');
      router.push(`/d/${deckId}/c/${encodeURIComponent(letter)}`);
    } catch (e) {
      setProblem(errorText(t, e, { n: deck!.cards_per_writer }));
      setBusy(null);
      // Somebody was quicker: show whose square it is now, without waiting for the next look.
      void refresh();
    }
  }

  function pick(letter: string) {
    setProblem(null);
    const card = byLetter.get(letter);
    if (card && (card.author_id === me?.id || isOwner) && selected === letter) {
      router.push(`/d/${deckId}/c/${encodeURIComponent(letter)}`);
      return;
    }
    setSelected(letter);
  }

  return (
    <div className={styles.boardLayout}>
      <section>
        <h2 className={styles.h2}>{t('board.title')}</h2>
        <p className={styles.lede}>{openCount ? t('board.lede', { n: openCount }) : t('board.ledeDone')}</p>
        {cards.length === letters.length && cards.every((c) => c.text.trim()) && <p className={`notice ${styles.complete}`}>{t('board.complete')}</p>}
        <ClaimBoard letters={letters} entries={entries} selected={selected} busy={busy} onPick={pick} />
      </section>

      <aside className={styles.side}>
        {selected && (
          <div ref={panel} className={`panel ${styles.pickPanel}`}>
            {!sel ? (
              <>
                <p className={styles.pickTitle}>{t('card.open', { letter: selected })}</p>
                <ReadingCard lang={deck!.lang} letter={selected} text="" emptyLabel={selected} face={deck!.card_face} className={styles.ghostCard} />
                <button className="btn btn-solid btn-big" disabled={busy === selected} onClick={() => claim(selected)}>
                  {t('card.claimNow', { letter: selected })}
                </button>
              </>
            ) : (
              <>
                <p className={styles.pickTitle}>
                  {sel.author_id === me?.id ? t('board.claimed.you', { letter: selected }) : t('card.notYours', { name: sel.pen_name || nameOf(sel.author_id) })}
                </p>
                <CardPair className={styles.pair} deck={deck!} card={sel} letter={selected} readings={book} photos={photos} emptyLabel={selected} />
                {(sel.author_id === me?.id || isOwner) && (
                  <Link className="btn btn-ink" href={`/d/${deckId}/c/${encodeURIComponent(selected)}`}>
                    {sel.text.trim() ? t('deck.edit') : t('deck.write')}
                  </Link>
                )}
              </>
            )}
            {problem && <p role="alert" className={styles.problem}>{problem}</p>}
          </div>
        )}

        <div className={`panel ${styles.minePanel}`}>
          <h3 className={styles.h3}>{t('deck.yourCards')}</h3>
          {mine.length === 0 ? (
            <p className="muted">{t('deck.noCards')}</p>
          ) : (
            <ul className={styles.mineList}>
              {mine.map((c) => (
                <li key={c.id}>
                  <Link href={`/d/${deckId}/c/${encodeURIComponent(c.letter)}`} className={styles.mineItem}>
                    <span className={styles.mineLetter}>{c.letter}</span>
                    <span className={styles.mineText}>{c.text.trim().replace(/\s*\/\s*/g, '\n') || <span className="muted">{t('card.problem.empty')}</span>}</span>
                    <span className={styles.mineState} data-state={letterState(c)}>
                      {t(`board.legend.${letterState(c)}`)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={styles.people}>
          {members.map((m) => (
            <span key={m.user_id} className="chip">
              {m.display_name}
              {m.role === 'owner' && <small>{t('deck.owner')}</small>}
            </span>
          ))}
        </div>
      </aside>
    </div>
  );
}
