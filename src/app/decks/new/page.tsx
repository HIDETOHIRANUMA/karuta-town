'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppHeader } from '@/components/app/AppHeader';
import { errorText, useApi, useMe } from '@/lib/client/use-api';
import { useLang } from '@/lib/i18n/client';
import type { Lang } from '@/lib/ssml';
import { VOICES } from '@/lib/types';
import styles from '@/components/app/decks.module.css';

export default function NewDeckPage() {
  const { t, lang: uiLang } = useLang();
  const api = useApi();
  const router = useRouter();
  const { me, loading } = useMe();
  const [title, setTitle] = useState('');
  const [place, setPlace] = useState('');
  const [lang, setLang] = useState<Lang>(uiLang === 'ja' ? 'ja' : 'en');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !me) router.replace('/login?next=/decks/new');
    if (me && !name) setName(me.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, me, router]);

  async function create() {
    setBusy(true);
    setProblem(null);
    try {
      const id = await api.createDeck({ title: title.trim(), place: place.trim(), lang, voice: VOICES[lang][0], displayName: name.trim() });
      router.push(`/d/${id}`);
    } catch (e) {
      setProblem(errorText(t, e));
      setBusy(false);
    }
  }

  return (
    <>
      <AppHeader />
      <main className={`page ${styles.wrap}`}>
        <form
          className={`panel ${styles.newForm}`}
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <h1 className={styles.title}>{t('deck.new')}</h1>
          <label className="field">
            <span>{t('deck.title')}</span>
            <input className="input input-card" required maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} />
            <small>{t('deck.titleHint')}</small>
          </label>
          <label className="field">
            <span>{t('deck.place')}</span>
            <input className="input" maxLength={60} value={place} onChange={(e) => setPlace(e.target.value)} />
          </label>
          <fieldset className={styles.langs}>
            <legend>{t('deck.lang')}</legend>
            {(['ja', 'en'] as const).map((l) => (
              <label key={l} className={styles.langOption} data-on={lang === l}>
                <input type="radio" name="lang" value={l} checked={lang === l} onChange={() => setLang(l)} />
                <span className={styles.langGlyph}>{l === 'ja' ? 'あ' : 'A'}</span>
                {l === 'ja' ? t('deck.lang.ja') : t('deck.lang.en')}
              </label>
            ))}
          </fieldset>
          <label className="field">
            <span>{t('deck.yourName')}</span>
            <input className="input" required maxLength={20} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <button className="btn btn-solid btn-big" disabled={busy || !title.trim() || !name.trim()}>
            {t('deck.create')}
          </button>
          {problem && <p className={styles.problem}>{problem}</p>}
        </form>
      </main>
    </>
  );
}
