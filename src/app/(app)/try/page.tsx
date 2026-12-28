'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppHeader } from '@/components/app/AppHeader';
import { ApiError } from '@/lib/client/api';
import { errorText, useApi } from '@/lib/client/use-api';
import { useT } from '@/lib/i18n/client';
import type { Lang } from '@/lib/reading-book';
import styles from '@/components/app/auth.module.css';

export default function TryPage() {
  const t = useT();
  const api = useApi();
  const router = useRouter();
  const [busy, setBusy] = useState<Lang | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function open(lang: Lang) {
    setBusy(lang);
    setProblem(null);
    try {
      const login = await api.sandbox(lang);
      await api.signInGuest(login);
      router.push(`/d/${login.deckId}`);
    } catch (e) {
      setProblem(e instanceof ApiError && e.code === 'limit' ? t('sandbox.limit') : errorText(t, e));
      setBusy(null);
    }
  }

  return (
    <>
      <AppHeader />
      <main className={styles.wrap}>
        <div className={`panel ${styles.form}`}>
          <h1 className={styles.title}>{t('sandbox.title')}</h1>
          <p className="muted">{t('sandbox.lede')}</p>
          <button className="btn btn-solid btn-big" disabled={!!busy} onClick={() => open('en')}>
            {busy === 'en' ? t('sandbox.making') : t('try.en')}
          </button>
          <button className="btn btn-ink btn-big" disabled={!!busy} onClick={() => open('ja')}>
            {busy === 'ja' ? t('sandbox.making') : t('try.ja')}
          </button>
          {problem && <p className={styles.problem}>{problem}</p>}
        </div>
      </main>
    </>
  );
}
