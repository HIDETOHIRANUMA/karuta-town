'use client';

import { useLang } from '@/lib/i18n/client';
import styles from './site.module.css';

export function LangSwitch() {
  const { lang, setLang, t } = useLang();
  return (
    <button type="button" className={`btn btn-quiet btn-small ${styles.langBtn}`} aria-label={t('lang.switchLabel')} onClick={() => setLang(lang === 'ja' ? 'en' : 'ja')} lang={lang === 'ja' ? 'en' : 'ja'}>
      {t('lang.switch')}
    </button>
  );
}
