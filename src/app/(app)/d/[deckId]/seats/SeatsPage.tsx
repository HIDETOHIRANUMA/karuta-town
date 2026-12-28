'use client';

import { useEffect, useState } from 'react';
import { useDeck } from '@/components/app/DeckProvider';
import { QrCode } from '@/components/app/QrCode';
import type { NewSeat, Seat } from '@/lib/client/api';
import { errorText, useApi } from '@/lib/client/use-api';
import { useT } from '@/lib/i18n/client';
import styles from '@/components/app/pages.module.css';
import own from './seats.module.css';

export function SeatsPage() {
  const t = useT();
  const api = useApi();
  const { deckId, deck, isOwner, refresh } = useDeck();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [names, setNames] = useState('');
  const [fresh, setFresh] = useState<NewSeat[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (isOwner) api.seats(deckId).then(setSeats, (e) => setProblem(errorText(t, e)));
  }, [api, deckId, isOwner, t]);
  if (!isOwner) return <p className="muted">{t('error.notMember')}</p>;

  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  const joinUrl = (s: NewSeat) => `${origin}/j/${s.id}#${s.code}`;

  async function make() {
    const list = names
      .split('\n')
      .map((n) => n.trim())
      .filter(Boolean);
    if (!list.length) return;
    setBusy(true);
    setProblem(null);
    try {
      const made = await api.makeSeats(deckId, list);
      setFresh(made);
      setNames('');
      setSeats(await api.seats(deckId));
      await refresh();
    } catch (e) {
      setProblem(errorText(t, e));
    } finally {
      setBusy(false);
    }
  }

  async function reset(seat: Seat) {
    try {
      const s = await api.resetSeat(deckId, seat.id);
      setFresh([s]);
    } catch (e) {
      setProblem(errorText(t, e));
    }
  }

  return (
    <div>
      <div className={own.screen}>
        <h2 className={styles.h2}>{t('seats.title')}</h2>
        <p className={styles.lede}>{t('seats.lede')}</p>
        <div className={own.cols}>
          <form
            className={`panel ${own.make}`}
            onSubmit={(e) => {
              e.preventDefault();
              void make();
            }}
          >
            <label className="field">
              <span>{t('seats.names')}</span>
              <textarea className="textarea" rows={8} value={names} onChange={(e) => setNames(e.target.value)} />
            </label>
            <button className="btn btn-solid" disabled={busy || !names.trim()}>
              {t('seats.make')}
            </button>
            {problem && <p role="alert" className={styles.problem}>{problem}</p>}
          </form>
          <div>
            {seats.length === 0 ? (
              <p className="muted">{t('seats.none')}</p>
            ) : (
              <ul className={own.list}>
                {seats.map((s) => (
                  <li key={s.id}>
                    <span className={own.nick}>{s.nickname}</span>
                    <span className={s.joined_at ? own.joined : 'muted'}>{s.joined_at ? t('seats.joined') : t('seats.waiting')}</span>
                    <button className="btn btn-quiet btn-small" onClick={() => reset(s)} aria-label={t('seats.reset', { name: s.nickname })}>
                      {t('seats.newCode')}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {fresh.length > 0 && (
        <section className={own.sheetWrap}>
          <div className={`${own.screen} ${own.sheetHead}`}>
            <p className="notice">{t('seats.codeOnce')}</p>
            <button className="btn btn-ink" onClick={() => window.print()}>
              {t('seats.print')}
            </button>
          </div>
          <div className={own.sheet}>
            {fresh.map((s) => (
              <article key={s.id} className={own.seat}>
                <p className={own.seatDeck}>{deck!.title}</p>
                <p className={own.seatName}>{s.nickname}</p>
                <QrCode className={own.qr} text={joinUrl(s)} label={t('seats.scan')} />
                <p className={own.seatScan}>{t('seats.scan')}</p>
                <p className={own.seatCode}>
                  <span className="num">{s.code.slice(0, 4)}</span> <span className="num">{s.code.slice(4)}</span>
                </p>
              </article>
            ))}
          </div>
          <p className={`${own.note} muted`}>{t('seats.sheetNote')}</p>
        </section>
      )}
    </div>
  );
}
