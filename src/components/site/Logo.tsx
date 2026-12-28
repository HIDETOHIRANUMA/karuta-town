'use client';

import Link from 'next/link';
import { useLang } from '@/lib/i18n/client';
import { frontPage } from '@/lib/i18n/lang';
import styles from './site.module.css';

/** `compact`: on a phone only the mark shows, to leave room for a signed-in menu. */
export function Logo({ compact = false }: { compact?: boolean }) {
  const { lang } = useLang();
  return (
    <Link href={frontPage(lang)} className={styles.logo} aria-label="Karuta Town">
      <span className={styles.mark} aria-hidden />
      <span className={compact ? styles.compactWord : undefined}>Karuta Town</span>
    </Link>
  );
}
