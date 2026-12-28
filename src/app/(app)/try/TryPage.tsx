'use client';

import { useRouter } from 'next/navigation';
import { useState, type CSSProperties } from 'react';
import { AppHeader } from '@/components/app/AppHeader';
import { Art } from '@/components/art/scenes';
import { PictureCard, ReadingCard } from '@/components/card/Cards';
import { KAZAMINE, MAPLE_HOLLOW } from '@/content/sample-decks';
import { ApiError } from '@/lib/client/api';
import { errorText, useApi } from '@/lib/client/use-api';
import { useLang } from '@/lib/i18n/client';
import { LETTER_SETS } from '@/lib/kana';
import type { Lang } from '@/lib/reading-book';
import form from '@/components/app/auth.module.css';
import styles from './try.module.css';

export function TryPage() {
  const { lang: ui, t } = useLang();
  const api = useApi();
  const router = useRouter();
  const [busy, setBusy] = useState<Lang | null>(null);
  const [slow, setSlow] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function open(lang: Lang) {
    setBusy(lang);
    setProblem(null);
    const long = setTimeout(() => setSlow(true), 2500);
    try {
      const login = await api.sandbox(lang);
      await api.signInGuest(login);
      router.push(`/d/${login.deckId}`);
    } catch (e) {
      setProblem(e instanceof ApiError && e.code === 'limit' ? t('sandbox.limit') : errorText(t, e));
      setBusy(null);
    } finally {
      clearTimeout(long);
      setSlow(false);
    }
  }

  // The town that speaks the visitor's language stands first.
  const towns = ui === 'ja' ? [KAZAMINE, MAPLE_HOLLOW] : [MAPLE_HOLLOW, KAZAMINE];
  return (
    <>
      <AppHeader />
      <main className={form.wrap}>
        <div className={`panel ${styles.panel}`}>
          <h1 className={form.title}>{busy ? t('sandbox.making') : t('sandbox.title')}</h1>
          {busy ? (
            <>
              <div className={`${styles.letters} ${busy === 'ja' ? styles.kana : ''}`} lang={busy} aria-hidden>
                {LETTER_SETS[busy === 'ja' ? 'kana44' : 'az26'].map((letter, i) => (
                  <span key={letter} style={{ '--i': i } as CSSProperties}>
                    {letter}
                  </span>
                ))}
              </div>
              <p className={styles.wait} role="status">
                {slow && t('sandbox.waking')}
              </p>
            </>
          ) : (
            <>
              <p className="muted">{t('sandbox.lede')}</p>
              {problem && <p role="alert" className={form.problem}>{problem}</p>}
              <div className={styles.towns}>
                {towns.map(({ key, lang, cards: [first], readings, lesson }, i) => (
                  <div key={key} className={styles.town}>
                    <div className={styles.pile} aria-hidden>
                      <ReadingCard lang={lang} letter={first.letter} text={first.text} readings={[...readings, lesson]} author={first.penName} />
                      <PictureCard lang={lang} letter={first.letter} art={<Art id={first.scene} />} />
                    </div>
                    <button className={`btn ${i ? 'btn-ink' : 'btn-solid'}`} onClick={() => open(lang)}>
                      {t(`try.${lang}`)}
                    </button>
                    <span className={styles.language}>{t(`try.${lang}.language`)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
