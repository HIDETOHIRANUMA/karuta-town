import { klee } from '@/app/font-klee';
import { RootShell, siteMetadata, siteViewport } from '@/components/site/RootShell';
import { getLang } from '@/lib/i18n/server';

export const generateMetadata = async () => siteMetadata(await getLang());
export const viewport = siteViewport;

// The app itself: in the language the visitor chose, or the one their browser asks for.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RootShell lang={await getLang()} fonts={klee.variable}>
      {children}
    </RootShell>
  );
}
