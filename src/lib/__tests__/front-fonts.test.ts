import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { frontLetters } from '@/app/front-fonts/letters';
import { Landing } from '@/components/landing/Landing';
import { Lessons } from '@/components/lessons/Lessons';
import { Lost } from '@/components/site/Lost';
import { LangProvider } from '@/lib/i18n/client';
import type { UiLang } from '@/lib/i18n/lang';

const FOLDER = path.join(process.cwd(), 'src', 'app', 'front-fonts');
const css = readFileSync(path.join(FOLDER, 'front-fonts.css'), 'utf8');

/** The files of the style sheet, and the letters it says are in them. */
const files = [...css.matchAll(/url\('\.\/([a-z]+-\d+)-(both|ja)\.woff2'\)[^}]*unicode-range: ([^;]+);/g)].map(([, face, part, ranges]) => ({
  face,
  part: part as 'both' | 'ja',
  letters: ranges.split(', ').flatMap((r) => {
    const [from, to = from] = r.slice(2).split('-').map((hex) => parseInt(hex, 16));
    return Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i));
  }),
}));

const textOf = (page: ReactElement, lang: UiLang) => {
  const html = renderToStaticMarkup(h(LangProvider, { lang, children: page }));
  const text = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]*>/g, '');
  return new Set([...text.replace(/&(amp|lt|gt|quot|#x27);/g, ' ')].filter((c) => !/[\n\u200b\u2060]/.test(c)));
};

describe('the fonts of the front pages', () => {
  it('hold the letters of today’s texts (if not: npm run front:fonts)', () => {
    const letters = frontLetters();
    expect(files.map(({ face, part }) => `${face}-${part}`)).toHaveLength(12);
    for (const { face, part, letters: there } of files) {
      expect(existsSync(path.join(FOLDER, `${face}-${part}.woff2`))).toBe(true);
      expect(new Set(there)).toEqual(new Set(letters[part]));
    }
  });

  const { both, ja } = frontLetters();
  it.each<[string, ReactElement, UiLang, string[]]>([
    ['the front page in English', h(Landing, { lang: 'en' }), 'en', both],
    ['the front page in Japanese', h(Landing, { lang: 'ja' }), 'ja', [...both, ...ja]],
    ['the lesson plan in English', h(Lessons, { lang: 'en' }), 'en', both],
    ['the lesson plan in Japanese', h(Lessons, { lang: 'ja' }), 'ja', [...both, ...ja]],
    ['the 404 page', h(Lost), 'en', both],
  ])('%s shows no letter they lack', (_, page, lang, letters) => {
    const there = new Set(letters);
    expect([...textOf(page, lang)].filter((c) => !there.has(c))).toEqual([]);
  });
});
