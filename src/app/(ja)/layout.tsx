import { fraunces } from '@/app/font-latin';
import '@/app/front-fonts/front-fonts.css';
import { RootShell, siteMetadata, siteViewport } from '@/components/site/RootShell';

export const metadata = siteMetadata('ja');
export const viewport = siteViewport;

export default function JapaneseFrontLayout({ children }: { children: React.ReactNode }) {
  return <RootShell lang="ja" fonts={fraunces.variable}>{children}</RootShell>;
}
