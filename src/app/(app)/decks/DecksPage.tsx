'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AppHeader } from '@/components/app/AppHeader';
import { errorText, useLoad } from '@/lib/client/use-api';
import { useT } from '@/lib/i18n/client';
import styles from '@/components/app/decks.module.css';

export function DecksPage() {
  const t = useT();
  const router = useRouter();
  const { data: decks, error, loading, reload } = useLoad((api) => api.myDecks(), 'my-decks');
  useEffect(() => {
    if (error?.code === 'signed-out') router.replace('/login?next=/decks');
  }, [error, router]);

  return (
    <>
      <AppHeader />
      <main className={`page ${styles.wrap}`}>
        <div className={styles.head}>
          <h1 className={styles.title}>{t('deck.mine')}</h1>
          <Link className="btn btn-solid" href="/decks/new">
            {t('deck.new')}
          </Link>
        </div>
        {loading ? (
          <p className="muted">{t('common.loading')}</p>
        ) : error && error.code !== 'signed-out' ? (
          <div className={styles.empty}>
            <p role="alert">{errorText(t, error)}</p>
            <button className="btn" onClick={reload}>
              {t('common.again')}
            </button>
          </div>
        ) : !decks?.length ? (
          <div className={styles.empty}>
            <p>{t('deck.none')}</p>
            <Link className="btn" href="/try">
              {t('try.title')}
            </Link>
          </div>
        ) : (
          <ul className={styles.grid}>
            {decks.map((d) => (
              <li key={d.id}>
                <Link href={`/d/${d.id}`} className={`panel ${styles.deck}`}>
                  <span className={styles.place}>{d.place}</span>
                  <span className={styles.deckTitle}>{d.title}</span>
                  <span className={styles.meta}>
                    <span className="chip">{d.role === 'owner' ? t('deck.owner') : t('deck.writer')}</span>
                    <span className="muted">{d.lang === 'ja' ? t('deck.lang.ja') : t('deck.lang.en')}</span>
                  </span>
                  {d.is_sandbox && <span className={styles.sandbox}>{t('deck.sandbox')}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
