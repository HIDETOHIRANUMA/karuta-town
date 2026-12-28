'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useApi, useMe } from '@/lib/client/use-api';
import { wake } from '@/lib/client/wake';
import { useLang } from '@/lib/i18n/client';
import { frontPage } from '@/lib/i18n/lang';
import { Logo } from '@/components/site/Logo';
import { LangSwitch } from '@/components/site/LangSwitch';
import site from '@/components/site/site.module.css';
import styles from './app.module.css';

export function AppHeader() {
  const { lang, t } = useLang();
  const api = useApi();
  const router = useRouter();
  const { me } = useMe();
  useEffect(wake, []);
  return (
    <header className={`${site.header} ${styles.header}`}>
      <Logo compact />
      <span className={site.spacer} />
      <nav className={site.nav}>
        {me && !me.guest && (
          <Link className="btn btn-quiet btn-small" href="/decks">
            {t('nav.myDecks')}
          </Link>
        )}
        {me && (
          <span className={`${styles.who} ${site.hideSmall}`}>
            {me.name}
            {me.guest && me.name !== t('nav.guestName') && <small>{t('nav.guest')}</small>}
          </span>
        )}
        {me && (
          <button
            className="btn btn-quiet btn-small"
            onClick={async () => {
              await api.signOut();
              router.push(frontPage(lang));
            }}
          >
            {t('nav.signOut')}
          </button>
        )}
        <LangSwitch />
      </nav>
    </header>
  );
}
