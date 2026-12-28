import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { lessonClip } from '../../content/lesson-clips';
import { LESSONS } from '../../content/lessons';
import { checkCard } from '../card-check';
import { staticPageIn } from '../i18n/lang';
import { messages } from '../i18n/messages';

// The lesson plan is a deck, so it keeps a deck's rules: every card starts with its letter, keeps
// 5-7-5, and has a voice.
describe('the lesson plan', () => {
  it('spells the game in English and the app in Japanese', () => {
    const word = (lang: 'en' | 'ja') => LESSONS[lang].steps.map((step) => step.letter).join('');
    expect(word('en')).toBe('KARUTA');
    expect(word('ja')).toBe('まちのかるた');
  });

  it('tells the same six steps in both languages', () => {
    const shape = (lang: 'en' | 'ja') => LESSONS[lang].steps.map((step) => [step.scene, step.inApp]);
    expect(shape('ja')).toEqual(shape('en'));
  });

  for (const lang of ['en', 'ja'] as const) {
    for (const step of LESSONS[lang].steps) {
      it(`${lang} ${step.letter} (${step.scene}) is a proper card with a voice`, () => {
        const check = checkCard({ lang, letter: step.letter, text: step.verse, yomi: step.yomi });
        expect(check.problems).toEqual([]);
        if (lang === 'ja') expect(check.rhythm?.label).toBe('5・7・5');
        else expect(check.syllables).toEqual([5, 7, 5]);

        const clip = lessonClip(lang, step.scene);
        for (const span of clip.spans) expect(step.verse.slice(span.start, span.end)).toBe(span.text);
        expect(clip.spans.at(-1)!.timeMs).toBeLessThan(clip.durationMs);
        const file = join(process.cwd(), 'public', clip.url!);
        expect(existsSync(file)).toBe(true);
        expect(readFileSync(file).length).toBeGreaterThan(10_000);
        for (const key of step.inApp) expect(messages[lang][key]).toBeTruthy();
      });
    }
  }
});

describe('the other language of a page', () => {
  it('changes the address of a static page and leaves the app’s own pages alone', () => {
    expect(staticPageIn('ja', '/')).toBe('/ja');
    expect(staticPageIn('en', '/ja')).toBe('/');
    expect(staticPageIn('ja', '/lessons')).toBe('/ja/lessons');
    expect(staticPageIn('en', '/ja/lessons')).toBe('/lessons');
    expect(staticPageIn('ja', '/decks/new')).toBeNull();
  });
});
