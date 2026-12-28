import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { fontVariables } from '@/app/fonts';
import '@/app/globals.css';
import { PaperDefs } from '@/components/art/PaperDefs';
import { LangProvider } from '@/lib/i18n/client';
import type { UiLang } from '@/lib/i18n/lang';

const ABOUT: Record<UiLang, { description: string; picture: string }> = {
  en: {
    description: 'A class or a whole town writes its own karuta card game, one letter per person, and teaches the reader voice how to say its own place names.',
    picture: 'Every town has words only it knows how to say. A fan of paper-cut karuta cards.',
  },
  ja: {
    description: '学級や町のみんなで、1人1文字ずつ町のかるたを作るアプリです。声が地名を読みまちがえたら、町の人が一度教えるだけで、すべての札がその読み方になります。',
    picture: '町の名前は、町の人がいちばん上手に読める。切り絵のかるたの札が並んだ絵。',
  },
};

/** What the browser's tab, a search result and a link shared in a chat say about a page. */
export function siteMetadata(lang: UiLang, title?: string): Metadata {
  const { description, picture } = ABOUT[lang];
  return {
    metadataBase: new URL(process.env.KT_SITE_URL || 'https://karuta-town.amplify.app'),
    title: title ?? { default: 'Karuta Town', template: '%s · Karuta Town' },
    description,
    icons: { icon: '/icon.svg', apple: '/apple-touch-icon.png' },
    openGraph: { type: 'website', siteName: 'Karuta Town', title: title ?? 'Karuta Town', description, images: [{ url: `/og-${lang}.jpg`, width: 1200, height: 630, alt: picture }] },
    twitter: { card: 'summary_large_image' },
  };
}

export const siteViewport: Viewport = { themeColor: '#f4eee2' };

/** The document every page sits in. The app has three root layouts, which differ only in how they know the language. */
export function RootShell({ lang, fonts = '', children }: { lang: UiLang; fonts?: string; children: ReactNode }) {
  return (
    <html lang={lang} className={`${fontVariables} ${fonts}`.trim()}>
      <body>
        <PaperDefs />
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
