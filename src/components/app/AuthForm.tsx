'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { errorText, useApi } from '@/lib/client/use-api';
import { useT } from '@/lib/i18n/client';
import styles from './auth.module.css';

/** Only same-site paths, so a crafted link can't send someone elsewhere after sign-in. */
export function safeNext(raw: string | null): string {
  return raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/decks';
}

export function AuthForm({ mode }: { mode: 'signin' | 'signup' }) {
  const t = useT();
  const api = useApi();
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  async function submit() {
    setBusy(true);
    setProblem(null);
    try {
      if (mode === 'signin') {
        await api.signIn(email.trim(), password);
        router.push(next);
      } else {
        const out = await api.signUp(email.trim(), password, name.trim(), `${window.location.origin}${next}`);
        if (out.signedIn) router.push(next);
        else setCheckEmail(true);
      }
    } catch (e) {
      setProblem(errorText(t, e));
    } finally {
      setBusy(false);
    }
  }

  if (checkEmail) return <p className="notice">{t('auth.checkEmail')}</p>;
  return (
    <form
      className={`panel ${styles.form}`}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <h1 className={styles.title}>{mode === 'signin' ? t('auth.signIn') : t('auth.signUp')}</h1>
      {mode === 'signup' && (
        <label className="field">
          <span>{t('auth.name')}</span>
          <input className="input" required maxLength={40} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
      )}
      <label className="field">
        <span>{t('auth.email')}</span>
        <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="field">
        <span>{t('auth.password')}</span>
        <input
          className="input"
          type="password"
          required
          minLength={8}
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {mode === 'signup' && <small>{t('auth.passwordHint')}</small>}
      </label>
      <button className="btn btn-solid btn-big" disabled={busy}>
        {mode === 'signin' ? t('auth.signIn') : t('auth.signUp')}
      </button>
      {problem && <p role="alert" className={styles.problem}>{problem}</p>}
      <Link className={styles.switch} href={`${mode === 'signin' ? '/signup' : '/login'}?next=${encodeURIComponent(next)}`}>
        {mode === 'signin' ? t('auth.noAccount') : t('auth.haveAccount')}
      </Link>
    </form>
  );
}
