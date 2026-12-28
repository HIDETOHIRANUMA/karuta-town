'use client';

import { useState } from 'react';
import { useDeck } from '@/components/app/DeckProvider';
import { errorText, useApi } from '@/lib/client/use-api';
import { useT } from '@/lib/i18n/client';
import { isValidReading, isValidSurface, tidyReading, usesSurface } from '@/lib/reading-book';
import styles from '@/components/app/pages.module.css';
import own from './readings.module.css';

export function ReadingsPage() {
  const t = useT();
  const api = useApi();
  const { deckId, deck, me, cards, readings, isOwner, nameOf, reloadReadings } = useDeck();
  const [surface, setSurface] = useState('');
  const [reading, setReading] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lang = deck!.lang;

  async function add() {
    setProblem(null);
    const said = tidyReading(lang, reading);
    if (!isValidSurface(surface.trim()) || !isValidReading(lang, said)) {
      setProblem(t(lang === 'ja' ? 'fix.badReading.ja' : 'fix.badReading.en'));
      return;
    }
    setBusy(true);
    try {
      await api.teach(deckId, surface.trim(), said);
      await reloadReadings();
      setSurface('');
      setReading('');
    } catch (e) {
      setProblem(errorText(t, e));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    try {
      await api.removeReading(id);
      await reloadReadings();
    } catch (e) {
      setProblem(errorText(t, e));
    }
  }

  return (
    <div className={own.wrap}>
      <h2 className={styles.h2}>{t('book.title')}</h2>
      <p className={styles.lede}>{t('book.lede')}</p>

      {readings.length === 0 ? (
        <p className="muted">{t('book.empty')}</p>
      ) : (
        <ul className={own.list}>
          {readings.map((r) => {
            const used = cards.filter((c) => usesSurface(c.text, r.surface, lang)).length;
            return (
              <li key={r.id} className={own.row}>
                <ruby className={own.word} lang={lang}>
                  {r.surface}
                  <rt>{r.reading}</rt>
                </ruby>
                <span className={own.meta}>
                  <span>{t('book.usedIn', { n: used })}</span>
                  <span className="muted">{nameOf(r.added_by)}</span>
                </span>
                {(isOwner || r.added_by === me?.id) && (
                  <button className="btn btn-quiet btn-small" onClick={() => remove(r.id)}>
                    {t('book.delete')}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <form
        className={`panel ${own.add}`}
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <h3 className={styles.h3}>{t('book.add')}</h3>
        <div className={own.addRow}>
          <label className="field">
            <span>{t('book.surface')}</span>
            <input className="input input-card" value={surface} maxLength={24} onChange={(e) => setSurface(e.target.value)} lang={lang} />
          </label>
          <label className="field">
            <span>{t('book.reading')}</span>
            <input
              className="input input-card"
              value={reading}
              maxLength={48}
              placeholder={t(lang === 'ja' ? 'fix.placeholder.ja' : 'fix.placeholder.en')}
              onChange={(e) => setReading(e.target.value)}
              lang={lang}
            />
          </label>
          <button className="btn btn-ink" disabled={busy || !surface.trim() || !reading.trim()}>
            {t('fix.teach')}
          </button>
        </div>
        {problem && <p role="alert" className={styles.problem}>{problem}</p>}
      </form>
    </div>
  );
}
