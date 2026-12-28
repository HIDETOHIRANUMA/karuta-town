import type { Metadata } from 'next';
import { LESSONS } from '@/content/lessons';
import type { UiLang } from '@/lib/i18n/lang';

const PICTURE: Record<UiLang, string> = {
  en: 'A class deck in eight lessons. Six paper-cut cards whose letters spell KARUTA.',
  ja: '8時間で作る、町のかるた。切り絵の札が6枚、頭の文字は「まちのかるた」。',
};

/** What a tab, a search result and a link shared among teachers say about the lesson plan. */
export function lessonsMetadata(lang: UiLang): Metadata {
  const { pageTitle: title, description } = LESSONS[lang];
  return {
    title,
    description,
    openGraph: { type: 'website', siteName: 'Karuta Town', title, description, images: [{ url: `/og-lessons-${lang}.jpg`, width: 1200, height: 630, alt: PICTURE[lang] }] },
  };
}
