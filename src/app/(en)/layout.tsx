import { fraunces } from '@/app/font-latin';
import '@/app/front-fonts/front-fonts.css';
import { RootShell, siteMetadata, siteViewport } from '@/components/site/RootShell';
import { LANG_COOKIE } from '@/lib/i18n/lang';

export const metadata = siteMetadata('en');
export const viewport = siteViewport;

/** Runs before anything is drawn: a visitor who reads Japanese goes on to the same page in Japanese. */
const TO_JAPANESE = `(function(){var c=/(?:^|; )${LANG_COOKIE}=(\\w+)/.exec(document.cookie);if(c?c[1]==='ja':/^ja/.test(navigator.language))location.replace('/ja'+location.pathname.replace(/\\/$/,'')+location.hash)})()`;

// The front page and the lesson plan are static files, one per language. They are served from the
// edge without waking the server, so they stay up whatever happens to the month's allowance.
export default function EnglishFrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <RootShell lang="en" fonts={fraunces.variable}>
      <script dangerouslySetInnerHTML={{ __html: TO_JAPANESE }} />
      {children}
    </RootShell>
  );
}
