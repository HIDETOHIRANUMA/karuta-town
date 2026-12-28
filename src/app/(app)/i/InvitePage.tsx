'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppHeader } from '@/components/app/AppHeader';
import { ApiError } from '@/lib/client/api';
import { useHash } from '@/lib/client/use-hash';
import { errorText, useApi, useMe } from '@/lib/client/use-api';
import { useT } from '@/lib/i18n/client';
import styles from '@/components/app/auth.module.css';

// An invite link is /i#<code>: after the #, so the code stays out of server logs.
export function InvitePage() {
  const t = useT();
  const api = useApi();
  const router = useRouter();
  const { me } = useMe();
  const code = useHash();
  const [deck, setDeck] = useState<{ title: string; place: string; open: boolean } | null>(null);
  const [failed, setFailed] = useState<unknown>(null);
  const [nameInput, setName] = useState<string | null>(null);
  const name = nameInput ?? (me && !me.guest ? me.name : '');
  // A link that is wrong or was replaced says so; no connection, or too many tries, says that.
  const wrongLink = failed instanceof ApiError && ['not-member', 'not-found', 'bad-input'].includes(failed.code);
  const bad = code === '' || wrongLink ? t('invite.bad') : failed ? errorText(t, failed) : null;
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (code) api.peekInvite(code).then(setDeck, setFailed);
  }, [api, code]);

  async function join() {
    if (!code) return;
    setBusy(true);
    setProblem(null);
    try {
      const out = await api.joinInvite(code, name.trim());
      router.replace(`/d/${out.deckId}`);
    } catch (e) {
      setProblem(errorText(t, e));
      setBusy(false);
    }
  }

  return (
    <>
      <AppHeader />
      <main className={styles.wrap}>
        <form
          className={`panel ${styles.form}`}
          onSubmit={(e) => {
            e.preventDefault();
            void join();
          }}
        >
          {!deck && <h1 className="visually-hidden">{t('invite.join')}</h1>}
          {bad ? (
            <p role="alert" className={styles.problem}>{bad}</p>
          ) : !deck ? (
            <p className="muted">{t('common.loading')}</p>
          ) : (
            <>
              <p className={styles.switch}>{deck.place}</p>
              <h1 className={styles.title}>{t('invite.joinTitle', { title: deck.title })}</h1>
              <p className="muted">{t('invite.joinLede')}</p>
              {!deck.open && <p className={styles.problem}>{t('board.closed')}</p>}
              <label className="field">
                <span>{t('deck.yourName')}</span>
                <input className="input" required maxLength={20} value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <button className="btn btn-solid btn-big" disabled={busy || !name.trim() || !deck.open}>
                {t('invite.join')}
              </button>
              {problem && <p role="alert" className={styles.problem}>{problem}</p>}
            </>
          )}
        </form>
      </main>
    </>
  );
}
