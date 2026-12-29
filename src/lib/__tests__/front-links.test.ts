import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Landing } from '@/components/landing/Landing';
import { Lessons } from '@/components/lessons/Lessons';
import { LangProvider } from '@/lib/i18n/client';
import type { UiLang } from '@/lib/i18n/lang';

// next/link fetches the page behind a link as soon as it is in view.
vi.mock('next/link', () => ({ default: (props: object) => h('a', { ...props, 'data-fetches': '' }) }));

const STATIC = ['/', '/ja', '/lessons', '/ja/lessons'];

describe('the static pages', () => {
  it.each<[string, (lang: UiLang) => ReactElement]>([
    ['the front page', (lang) => h(Landing, { lang })],
    ['the lesson plan', (lang) => h(Lessons, { lang })],
  ])('%s asks the server for nothing when it is only loaded', (_, page) => {
    for (const lang of ['en', 'ja'] as const) {
      const html = renderToStaticMarkup(h(LangProvider, { lang, children: page(lang) }));
      const links = [...html.matchAll(/<a [^>]*>/g)].map(([tag]) => ({ to: /href="([^"]*)"/.exec(tag)?.[1] ?? '', fetches: tag.includes('data-fetches') }));
      expect(links.filter(({ to }) => to === '/try').length).toBeGreaterThan(0);
      expect(links.filter(({ to, fetches }) => fetches && !STATIC.includes(to))).toEqual([]);
    }
  });
});
