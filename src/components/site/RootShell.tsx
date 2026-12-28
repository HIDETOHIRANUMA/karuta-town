import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { fontVariables } from '@/app/fonts';
import '@/app/globals.css';
import { PaperDefs } from '@/components/art/PaperDefs';
import { LangProvider } from '@/lib/i18n/client';
import type { UiLang } from '@/lib/i18n/lang';

export const siteMetadata: Metadata = {
  title: { default: 'Karuta Town', template: '%s · Karuta Town' },
  description:
    'A class or a whole town writes its own karuta card game, one letter per person, and teaches the reader voice how to say its own place names.',
  icons: { icon: '/icon.svg' },
};

export const siteViewport: Viewport = { themeColor: '#f4eee2' };

/** The document every page sits in. The app has three root layouts, which differ only in how they know the language. */
export function RootShell({ lang, children }: { lang: UiLang; children: ReactNode }) {
  return (
    <html lang={lang} className={fontVariables}>
      <body>
        <PaperDefs />
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
