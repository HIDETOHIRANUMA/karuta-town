'use client';

import { SiteHeader } from '@/components/site/SiteHeader';
import { useT } from '@/lib/i18n/client';
import styles from '@/components/site/site.module.css';

/** For a page that could not be made, most likely because the database gave no answer. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  const t = useT();
  return (
    <>
      <SiteHeader />
      <main className={styles.lost}>
        <h1 role="alert">{t('common.failed')}</h1>
        <button className="btn btn-solid" onClick={retry}>
          {t('common.again')}
        </button>
      </main>
    </>
  );
}
