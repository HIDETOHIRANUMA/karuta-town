import Link from 'next/link';
import type { ReactNode } from 'react';
import { LangSwitch } from './LangSwitch';
import styles from './site.module.css';

/** `compact`: on a phone only the mark shows, to leave room for a signed-in menu. */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className={styles.logo} aria-label="Karuta Town">
      <span className={styles.mark} aria-hidden />
      <span className={compact ? styles.compactWord : undefined}>Karuta Town</span>
    </Link>
  );
}

export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className={styles.header}>
      <Logo />
      <span className={styles.spacer} />
      <nav className={styles.nav}>
        {children}
        <LangSwitch />
      </nav>
    </header>
  );
}
