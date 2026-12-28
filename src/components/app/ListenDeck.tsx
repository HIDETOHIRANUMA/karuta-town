'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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
  const order = LETTER_SETS[deck.lang === 'ja' ? 'kana44' : 'az26'];
  const cards = [...deck.cards].sort((a, b) => order.indexOf(a.letter) - order.indexOf(b.letter));
  const [current, setCurrent] = useState<string | null>(null);
  const [clip, setClip] = useState<Clip | null>(null);
  const [all, setAll] = useState(false);
  const player = useClipPlayer(clip);
  const { prime } = player;
  const span = clip && player.nowMs !== null ? spanAt(clip.spans, player.nowMs) : null;
  const started = useRef(false);

  const playCard = useCallback(
    async (id: string) => {
      const card = deck.cards.find((c) => c.id === id);
      if (!card) return;
      prime();
      setCurrent(id);
      started.current = false;
      setClip(await fetchClip(deck, card));
      document.getElementById(`card-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    },
    [deck, prime],
  );

  // Start each clip once it is loaded; in "play the deck", go on to the next card.
  useEffect(() => {
    if (clip && !started.current) {
      started.current = true;
      void player.play();
    }
  }, [clip, player]);
  useEffect(() => {
    if (!all || !clip || player.playing || !started.current || player.nowMs !== null) return;
    const i = cards.findIndex((c) => c.id === current);
    const next = cards[i + 1];
    const timer = setTimeout(() => (next ? void playCard(next.id) : setAll(false)), 900);
    return () => clearTimeout(timer);
  }, [all, cards, clip, current, playCard, player.nowMs, player.playing]);

  return (
    <main className={`page ${styles.wrap}`}>
      <header className={styles.head}>
        <p className={styles.place}>{deck.place}</p>
        <h1 className={styles.title}>{t('listen.title', { title: deck.title })}</h1>
        <p className="muted">{t('listen.by', { n: deck.authors, place: deck.place })}</p>
        <button
          className="btn btn-solid btn-big"
          onClick={() => {
            setAll(true);
            if (cards[0]) void playCard(cards[0].id);
          }}
        >
          {t('listen.play')}
        </button>
      </header>
      <ul className={styles.grid}>
        {cards.map((c) => {
          const scene = deck.sandbox ? sampleSceneFor(deck.lang, c.letter, c.text) : null;
          const on = current === c.id;
          return (
            <li key={c.id} id={`card-${c.id}`} className={on ? styles.on : undefined}>
              <button className={styles.pair} onClick={() => void playCard(c.id)} aria-label={`${t('voice.play')} ${c.letter}`}>
                <ReadingCard lang={deck.lang} letter={c.letter} text={c.text} readings={deck.readings} author={c.penName} face={deck.face} now={on && span ? { start: span.start, end: span.end } : null} />
                <PictureCard lang={deck.lang} letter={c.letter} photoUrl={c.photoUrl} art={scene ? <Art id={scene} /> : null} face={deck.face} />
              </button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
