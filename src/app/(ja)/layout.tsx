import { RootShell, siteMetadata, siteViewport } from '@/components/site/RootShell';

export const metadata = siteMetadata('ja');
export const viewport = siteViewport;

export default function JapaneseFrontLayout({ children }: { children: React.ReactNode }) {
  return <RootShell lang="ja">{children}</RootShell>;
}
