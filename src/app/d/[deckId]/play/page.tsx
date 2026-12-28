'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { pictureFor } from '@/components/app/CardArt';
import { useDeck } from '@/components/app/DeckProvider';
import { PictureCard, ReadingCard } from '@/components/card/Cards';
import { useClipPlayer, type Clip } from '@/components/voice/useClipPlayer';
import { errorText, useApi } from '@/lib/client/use-api';
import { useT } from '@/lib/i18n/client';
import { spanAt } from '@/lib/speechmarks';
import type { Card } from '@/lib/types';
import styles from '@/components/app/pages.module.css';
import own from './play.module.css';

function shuffled<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Fetch every clip and keep its audio in memory, so the game survives a dropped connection. */
async function prepare(cards: Card[], fetchClip: (c: Card) => Promise<Clip>, onEach: () => void): Promise<Map<string, Clip>> {
  const out = new Map<string, Clip>();
  let next = 0;
  async function worker() {
    while (next < cards.length) {
      const card = cards[next++];
      const clip = await fetchClip(card);
      if (clip.url) {
        const res = await fetch(clip.url);
        if (!res.ok) throw new Error(`audio ${res.status}`);
        clip.url = URL.createObjectURL(await res.blob());
      }
      out.set(card.id, clip);
      onEach();
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  return out;
}

export default function PlayPage() {
  const t = useT();
  const api = useApi();
  const { deckId, deck, cards, readings, photos, nameOf } = useDeck();
  const approved = useMemo(() => cards.filter((c) => c.approved_at && c.text.trim()), [cards]);
  const [clips, setClips] = useState<Map<string, Clip> | null>(null);
  const [done, setDone] = useState(0);
  const [preparing, setPreparing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [order, setOrder] = useState<Card[]>([]);
  const [index, setIndex] = useState(-1);
  const [revealed, setRevealed] = useState(false);
  const book = readings.map((r) => ({ surface: r.surface, reading: r.reading }));

  const current = index >= 0 && index < order.length ? order[index] : null;
  const clip = current ? clips?.get(current.id) ?? null : null;
  const player = useClipPlayer(clip);
  const span = clip && player.nowMs !== null ? spanAt(clip.spans, player.nowMs) : null;
  const autoplay = useRef(false);

  useEffect(
    () => () => {
      clips?.forEach((c) => c.url?.startsWith('blob:') && URL.revokeObjectURL(c.url));
    },
    [clips],
  );

  async function getReady() {
    setPreparing(true);
    setProblem(null);
    setDone(0);
    try {
      const map = await prepare(approved, (c) => api.voice(deckId, { cardId: c.id }), () => setDone((n) => n + 1));
      setClips(map);
    } catch (e) {
      setProblem(errorText(t, e));
    } finally {
      setPreparing(false);
    }
  }

  const go = useCallback((i: number) => {
    autoplay.current = true;
    setRevealed(false);
    setIndex(i);
  }, []);

  // Read each card as it comes up.
  useEffect(() => {
    if (!clip || !autoplay.current) return;
    autoplay.current = false;
    const timer = setTimeout(() => void player.play(), 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clip?.key, index]);

  useEffect(() => {
    if (index < 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (index < order.length) go(index + 1);
      } else if (e.key === 'r' || e.key === 'R') {
        void player.play();
      } else if (e.key === 'Enter') {
        setRevealed(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index, order.length, player]);

  if (index < 0 || !clips) {
    return (
      <div className={own.intro}>
        <h2 className={styles.h2}>{t('play.title')}</h2>
        <p className={styles.lede}>{t('play.lede')}</p>
        {!clips ? (
          <>
            <button className="btn btn-solid btn-big" disabled={preparing || !approved.length} onClick={getReady}>
              {preparing ? t('play.progress', { n: done, total: approved.length }) : t('play.prepare')}
            </button>
            {preparing && (
              <span className={own.prep} aria-hidden>
                <span style={{ width: `${(done / Math.max(1, approved.length)) * 100}%` }} />
              </span>
            )}
          </>
        ) : (
          <>
            <p className={styles.ok}>{t('play.ready', { n: clips.size })}</p>
            <button
              className="btn btn-solid btn-big"
              onClick={() => {
                setOrder(shuffled(approved));
                go(0);
              }}
            >
              {t('play.start')}
            </button>
          </>
        )}
        {!approved.length && <p className="muted">{t('print.onlyApproved')}</p>}
        {problem && <p className={styles.problem}>{problem}</p>}
      </div>
    );
  }

  if (!current) {
    return (
      <div className={own.intro}>
        <p className={own.end}>{t('play.end')}</p>
        <button
          className="btn btn-solid btn-big"
          onClick={() => {
            setOrder(shuffled(approved));
            go(0);
          }}
        >
          {t('play.shuffle')}
        </button>
      </div>
    );
  }

  const pic = pictureFor(deck!, current, photos);
  return (
    <div className={own.stage}>
      <p className={`num ${own.count}`}>{t('play.progress', { n: index + 1, total: order.length })}</p>
      <div className={own.table}>
        <div className={own.reader} key={current.id}>
          <ReadingCard
            lang={deck!.lang}
            letter={current.letter}
            text={current.text}
            readings={book}
            author={current.pen_name || nameOf(current.author_id)}
            face={deck!.card_face}
            now={span ? { start: span.start, end: span.end } : null}
          />
        </div>
        <div className={`${own.picture} ${revealed ? own.shown : ''}`} aria-hidden={!revealed}>
          <PictureCard lang={deck!.lang} letter={current.letter} photoUrl={pic.photoUrl} art={pic.art} face={deck!.card_face} />
        </div>
      </div>
      <div className={own.controls}>
        <button className="btn" onClick={() => void player.play()}>
          {t('play.again')}
        </button>
        <button className="btn" onClick={() => setRevealed(true)} disabled={revealed}>
          {t('play.reveal')}
        </button>
        <button className="btn btn-ink btn-big" onClick={() => go(index + 1)}>
          {t('play.next')}
        </button>
      </div>
    </div>
  );
}
