'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AppHeader } from '@/components/app/AppHeader';
import { ApiError } from '@/lib/client/api';
import { errorText, useApi } from '@/lib/client/use-api';
import { useHash } from '@/lib/client/use-hash';
import { useT } from '@/lib/i18n/client';
import { plainCode } from '@/lib/seat-code';
import styles from '@/components/app/auth.module.css';

// A seat card's QR code opens /j/<seat>#<code>. The code sits after the #, so it never reaches
// a server log; it is checked once and then taken out of the address bar.
export function JoinSeatPage() {
  const t = useT();
  const api = useApi();
  const router = useRouter();
  const { seatId } = useParams<{ seatId: string }>();
  const hash = useHash();
  const [code, setCode] = useState('');
  const [result, setState] = useState<'joining' | 'bad' | 'hello' | null>(null);
  // Before anything has happened: joining if the link carried a code, else ask for one.
  const state = result ?? (hash === null || hash ? 'joining' : 'ask');
  const [name, setName] = useState('');
  const [problem, setProblem] = useState('');
  const tried = useRef<string | null>(null);

  async function join(c: string) {
    setState('joining');
    try {
      const login = await api.join(seatId, plainCode(c));
      await api.signInGuest(login);
      setName(login.nickname ?? '');
      setState('hello');
      setTimeout(() => router.replace(`/d/${login.deckId}`), 1400);
    } catch (e) {
      const wrongCode = e instanceof ApiError && e.code === 'not-member';
      setProblem(wrongCode ? t('join.bad') : errorText(t, e));
      // The code from the link is still good: leave it in the field for another press.
      if (!wrongCode) setCode(c);
      setState('bad');
    }
  }

  useEffect(() => {
    if (!hash || tried.current === hash) return;
    tried.current = hash;
    void join(hash).finally(() => history.replaceState(null, '', window.location.pathname));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hash]);

  return (
    <>
      <AppHeader />
      <main className={styles.wrap}>
        <div className={`panel ${styles.form} ${styles.center}`}>
          {state === 'joining' && <h1 className={styles.plain}>{t('join.title')}</h1>}
          {state === 'hello' && <h1 className={styles.hello}>{t('join.hello', { name })}</h1>}
          {(state === 'ask' || state === 'bad') && (
            <form
              className={styles.center}
              onSubmit={(e) => {
                e.preventDefault();
                void join(code);
              }}
            >
              {state === 'bad' && <p role="alert" className={styles.problem}>{problem}</p>}
              <h1 className={styles.plain}>
                <label htmlFor="seat-code">{t('join.ask')}</label>
              </h1>
              <input id="seat-code" className="input num" style={{ fontSize: '1.5rem', letterSpacing: '0.2em', textAlign: 'center' }} value={code} maxLength={9} onChange={(e) => setCode(e.target.value)} autoCapitalize="none" autoComplete="off" />
              <button className="btn btn-solid btn-big" disabled={plainCode(code).length !== 8}>
                {t('invite.join')}
              </button>
            </form>
          )}
        </div>
      </main>
    </>
  );
}
