import Link from 'next/link';
import type { ReactNode } from 'react';
import { LangSwitch } from './LangSwitch';
import styles from './site.module.css';

export function Logo() {
  return (
    <Link href="/" className={styles.logo}>
      <span className={styles.mark} aria-hidden />
      Karuta Town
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
