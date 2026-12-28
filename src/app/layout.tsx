import type { Metadata, Viewport } from 'next';
import { PaperDefs } from '@/components/art/PaperDefs';
import { LangProvider } from '@/lib/i18n/client';
import { getLang } from '@/lib/i18n/server';
import { fontVariables } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Karuta Town', template: '%s · Karuta Town' },
  description:
    'A class or a whole town writes its own karuta card game, one letter per person, and teaches the reader voice how to say its own place names.',
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  themeColor: '#f4eee2',
};

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const lang = await getLang();
  return (
    <html lang={lang} className={fontVariables}>
      <body>
        <PaperDefs />
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
