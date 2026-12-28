'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Fragment, useEffect, useRef, type ReactNode } from 'react';
import { LETTER_SETS } from '@/lib/kana';
import { errorText } from '@/lib/client/use-api';
import { useT } from '@/lib/i18n/client';
import { AppHeader } from './AppHeader';
import { useDeck } from './DeckProvider';
import { SandboxGuide } from './SandboxGuide';
import styles from './app.module.css';

type Tab = { href: string; label: string; ownerOnly?: boolean; badge?: number };

export function DeckFrame({ children }: { children: ReactNode }) {
  const t = useT();
  const path = usePathname();
  const router = useRouter();
  const { deckId, deck, cards, members, isOwner, loading, error, tryAgain, paused } = useDeck();

  useEffect(() => {
    if (error?.code === 'signed-out') router.replace(`/login?next=${encodeURIComponent(path)}`);
  }, [error, path, router]);

  // On a phone the row of tabs is wider than the screen: bring the open one to the middle.
  const tabRow = useRef<HTMLElement>(null);
  const shown = !loading && !!deck;
  useEffect(() => {
    const row = tabRow.current;
    const open = row?.querySelector<HTMLElement>('[aria-current]');
    if (row && open) row.scrollLeft = open.offsetLeft - row.offsetLeft - (row.clientWidth - open.offsetWidth) / 2;
  }, [path, shown]);

  if (loading || error?.code === 'signed-out') {
    return (
      <>
        <AppHeader />
        <main className={`page ${styles.state}`} aria-busy>
          <p className="muted">{t('common.loading')}</p>
        </main>
      </>
    );
  }
  if (error || !deck) {
    const gone = !error || error.code === 'not-found' || error.code === 'not-member';
    return (
      <>
        <AppHeader />
        <main className={`page ${styles.state}`}>
          <p role="alert">{gone ? t('common.notFound') : errorText(t, error)}</p>
          {gone ? (
            <Link className="btn" href="/decks">
              {t('nav.myDecks')}
            </Link>
          ) : (
            <button className="btn btn-solid" onClick={tryAgain}>
              {t('common.again')}
            </button>
          )}
        </main>
      </>
    );
  }

  const total = LETTER_SETS[deck.letter_set].length;
  const written = cards.filter((c) => c.text.trim()).length;
  const waiting = cards.filter((c) => c.text.trim() && !c.approved_at).length + cards.filter((c) => c.photo_state === 'waiting').length;
  const base = `/d/${deckId}`;
  const tabs: Tab[] = [
    { href: base, label: t('deck.board') },
    { href: `${base}/readings`, label: t('deck.readings') },
    { href: `${base}/review`, label: t('deck.review'), ownerOnly: true, badge: waiting },
    { href: `${base}/seats`, label: t('deck.seats'), ownerOnly: true },
    { href: `${base}/print`, label: t('deck.print') },
    { href: `${base}/play`, label: t('deck.play') },
    { href: `${base}/settings`, label: t('deck.settings'), ownerOnly: true },
  ];
  const current = (href: string) => (href === base ? path === base || path.startsWith(`${base}/c/`) : path.startsWith(href));

  return (
    <>
      <AppHeader />
      <main>
        <div className={styles.deckHead}>
          <div className="page">
            <p className={styles.place}>{deck.place}</p>
            <h1 className={styles.deckTitle}>{deck.title}</h1>
            <div className={styles.progressRow}>
              <span className={styles.meter} aria-hidden>
                <span style={{ width: `${(written / total) * 100}%` }} />
              </span>
              <span className={styles.progressText}>{t('deck.progress', { done: written, total })}</span>
              <span className="muted">{t('deck.members', { n: members.length })}</span>
            </div>
            <nav ref={tabRow} className={styles.tabs} aria-label={deck.title}>
              {tabs
                .filter((tab) => !tab.ownerOnly || isOwner)
                .map((tab) => (
                  <Link key={tab.href} href={tab.href} className={styles.tab} aria-current={current(tab.href) ? 'page' : undefined}>
                    {tab.label}
                    {!!tab.badge && <span className={styles.badge}>{tab.badge}</span>}
                  </Link>
                ))}
            </nav>
          </div>
        </div>
        {deck.is_sandbox && <SandboxGuide />}
        <div className={`page ${styles.body}`}>{children}</div>
      </main>
      {paused && (
        <p className={styles.pausedNote} role="status">
          {/* One sentence per line when it has to wrap. */}
          {t('deck.paused')
            .split(/(?<=[。.])\s*/)
            .filter(Boolean)
            .map((sentence, i) => (
              <Fragment key={i}>
                {i > 0 && !/^[\u3000-\u9fff]/.test(sentence) && ' '}
                <span className={styles.sentence}>{sentence}</span>
              </Fragment>
            ))}
        </p>
      )}
    </>
  );
}
