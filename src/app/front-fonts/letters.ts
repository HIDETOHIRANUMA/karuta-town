// Every letter the front pages, the lesson plan and the 404 page can show. Their Japanese fonts are
// cut down to these, because a whole one is 120 files and a long style sheet, and the first page a
// visitor opens should not wait for that. Only `npm run front:fonts` and a test read this file.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { LANDING, SOURCES } from '@/content/landing';
import { LESSONS } from '@/content/lessons';
import { SAMPLE_DECKS } from '@/content/sample-decks';
import type { UiLang } from '@/lib/i18n/lang';
import { messages } from '@/lib/i18n/messages';

const range = (from: number, to: number) => String.fromCodePoint(...Array.from({ length: to - from + 1 }, (_, i) => from + i));

/** What a visitor may type into the demo, whatever the language: Latin letters with their accents, and all kana. */
const TYPED = [range(0x20, 0x7e), range(0xa0, 0xff), range(0x3041, 0x3094), range(0x30a1, 0x30fc), '–—‘’“”…·×→←、。「」『』（）・〜！？：々'].join('');

/** All the text in a content module, however deep it sits. */
const textIn = (x: unknown): string => (typeof x === 'string' ? x : x && typeof x === 'object' ? Object.values(x).map(textIn).join('') : '');

const written = (lang: UiLang) => textIn([LANDING[lang], LESSONS[lang], messages[lang], Object.values(SOURCES).map(({ title }) => title[lang])]);

/** The parts these pages are made of, for the few words that stand in the code itself. */
const parts = () =>
  ['art', 'board', 'card', 'landing', 'lessons', 'site', 'voice']
    .map((folder) => path.join(process.cwd(), 'src', 'components', folder))
    .flatMap((folder) => readdirSync(folder).filter((file) => file.endsWith('.tsx')).map((file) => readFileSync(path.join(folder, file), 'utf8')))
    .join('');

/** `both`: what the pages show in either language. `ja`: what only the Japanese ones add. */
export function frontLetters(): Record<'both' | 'ja', string[]> {
  const letters = (...texts: string[]) => new Set([...texts.join('')].filter((c) => !/[\n\u200b\u2060]/.test(c)));
  // The English page quotes the teacher's sentence as it was written, and the 404 page speaks both languages.
  const both = letters(TYPED, written('en'), textIn(SAMPLE_DECKS), LANDING.ja.classQuote, '日本語', 'その札は、このかるたにありません。');
  const ja = letters(written('ja'), parts());
  return { both: [...both].sort(), ja: [...ja].filter((c) => !both.has(c)).sort() };
}
