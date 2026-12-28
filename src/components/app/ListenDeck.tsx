'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Art } from '@/components/art/scenes';
import { PictureCard, ReadingCard } from '@/components/card/Cards';
import { useClipPlayer, type Clip } from '@/components/voice/useClipPlayer';
import { sampleSceneFor } from '@/content/sample-decks';
import { canSpeakOnDevice, deviceClip } from '@/lib/client/device-voice';
import { useT } from '@/lib/i18n/client';
import { LETTER_SETS } from '@/lib/kana';
import { spanAt } from '@/lib/word-spans';
import type { PublicDeck } from '@/lib/server/public-deck';
import styles from './listen.module.css';

async function fetchClip(deck: PublicDeck, card: PublicDeck['cards'][number]): Promise<Clip> {
  const standIn = process.env.KT_FAKE_BACKEND === '1';
  const ask = standIn
    ? { deck: deck.lang === 'ja' ? 'kazamine' : 'maple-hollow', readings: deck.readings, card: { text: card.text } }
    : { slug: deck.slug, cardId: card.id };
  try {
    const res = await fetch(standIn ? '/api/demo/voice' : '/api/listen/voice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(ask) });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } catch (e) {
    if (!canSpeakOnDevice(deck.lang)) throw e;
    return deviceClip(card.text, deck.readings, deck.lang);
  }
}

export function ListenDeck({ deck }: { deck: PublicDeck }) {
  const t = useT();
  const cards = useMemo(() => {
    const order = LETTER_SETS[deck.lang === 'ja' ? 'kana44' : 'az26'];
    return [...deck.cards].sort((a, b) => order.indexOf(a.letter) - order.indexOf(b.letter));
  }, [deck]);
  /** The card being read, or waited for. */
  const [current, setCurrent] = useState<number | null>(null);
  /** Its voice, once here. A new object every time a card is asked for, so the same card can be read again. */
  const [ready, setReady] = useState<{ clip: Clip } | null>(null);
  /** Going through the whole deck. */
  const [all, setAll] = useState(false);
  const [failed, setFailed] = useState(false);
  const player = useClipPlayer(ready?.clip ?? null);
  const { play, playing, prime, stop } = player;
  const span = ready && player.nowMs !== null ? spanAt(ready.clip.spans, player.nowMs) : null;

  const clips = useRef(new Map<string, Promise<Clip>>());
  /** Goes up with every tap, so a voice that arrives late can tell it is no longer wanted. */
  const turn = useRef(0);
  const begun = useRef<object | null>(null);
  const heard = useRef(false);

  const clipOf = useCallback(
    (card: PublicDeck['cards'][number]) => {
      const known = clips.current.get(card.id);
      if (known) return known;
      const made = fetchClip(deck, card);
      clips.current.set(card.id, made);
      made.catch(() => clips.current.delete(card.id));
      return made;
    },
    [deck],
  );

  const read = useCallback(
    async (at: number) => {
      const mine = ++turn.current;
      heard.current = false;
      setCurrent(at);
      setReady(null);
      setFailed(false);
      document.getElementById(`card-${cards[at].id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      try {
        const clip = await clipOf(cards[at]);
        if (turn.current === mine) setReady({ clip });
      } catch {
        if (turn.current !== mine) return;
        setFailed(true);
        setAll(false);
      }
    },
    [cards, clipOf],
  );

  const quit = useCallback(() => {
    turn.current++;
    stop();
    setAll(false);
    setCurrent(null);
    setReady(null);
    setFailed(false);
  }, [stop]);

  useEffect(() => {
    if (!ready || begun.current === ready) return;
    begun.current = ready;
    void play();
  }, [play, ready]);

  // While a card is read, the next one is fetched. Once it has been read, that one follows.
  const next = all && current !== null ? cards[current + 1] : undefined;
  useEffect(() => {
    if (playing) {
      heard.current = true;
      if (next) void clipOf(next).then((clip) => (clip.url ? fetch(clip.url) : null)).catch(() => {});
      return;
    }
    if (!heard.current || current === null) return;
    const timer = setTimeout(() => (next ? void read(current + 1) : quit()), next ? 900 : 300);
    return () => clearTimeout(timer);
  }, [clipOf, current, next, playing, quit, read]);

  const start = (at: number, wholeDeck: boolean) => {
    prime();
    setAll(wholeDeck);
    void read(at);
  };

  return (
    <main className={`page ${styles.wrap}`}>
      <header className={styles.head}>
        <p className={styles.place}>{deck.place}</p>
        <h1 className={styles.title}>{t('listen.title', { title: deck.title })}</h1>
        <p className="muted">{t('listen.by', { n: deck.authors, place: deck.place })}</p>
        <button className={`btn btn-big ${all ? 'btn-ink' : 'btn-solid'}`} disabled={!cards.length} onClick={() => (all ? quit() : start(0, true))}>
          {all ? t('voice.stop') : t('listen.play')}
        </button>
      </header>
      <ul className={styles.grid}>
        {cards.map((c, i) => {
          const scene = deck.sandbox ? sampleSceneFor(deck.lang, c.letter, c.text) : null;
          const on = current === i;
          return (
            <li key={c.id} id={`card-${c.id}`} className={on ? styles.on : undefined}>
              <button className={styles.pair} onClick={() => start(i, false)}>
                <span className="visually-hidden">{`${t('voice.play')} ${c.letter}: `}</span>
                <ReadingCard lang={deck.lang} letter={c.letter} text={c.text} readings={deck.readings} author={c.penName} face={deck.face} now={on && span ? { start: span.start, end: span.end } : null} />
                <PictureCard lang={deck.lang} letter={c.letter} photoUrl={c.photoUrl} art={scene ? <Art id={scene} /> : null} face={deck.face} />
              </button>
            </li>
          );
        })}
      </ul>
      {current !== null && (
        <div className={styles.bar} role="status">
          <b className={styles.letter}>{cards[current].letter}</b>
          <span>{failed ? t('voice.error') : !ready ? t('voice.loading') : ready.clip.device ? t('voice.device') : t('play.progress', { n: current + 1, total: cards.length })}</span>
          <button className={styles.stop} onClick={quit}>
            {failed ? t('common.close') : t('voice.stop')}
          </button>
        </div>
      )}
    </main>
  );
}
