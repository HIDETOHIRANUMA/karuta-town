import type { ReactNode } from 'react';
import { LangSwitch } from './LangSwitch';
import { Logo } from './Logo';
import styles from './site.module.css';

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
