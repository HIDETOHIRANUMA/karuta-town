export type UiLang = 'en' | 'ja';

export const LANG_COOKIE = 'kt_lang';

/** The front page and the lesson plan are static, one page per language. */
export const frontPage = (lang: UiLang) => (lang === 'ja' ? '/ja' : '/');
export const lessonsPage = (lang: UiLang) => (lang === 'ja' ? '/ja/lessons' : '/lessons');

/** The other language's page of a static page, or null for the app's own pages, which change language in place. */
export function staticPageIn(lang: UiLang, pathname: string): string | null {
  const page = [frontPage, lessonsPage].find((p) => p('en') === pathname || p('ja') === pathname);
  return page ? page(lang) : null;
}

/** Pick a UI language from a cookie value and an Accept-Language header. */
export function pickLang(cookie: string | undefined, acceptLanguage: string | null): UiLang {
  if (cookie === 'ja' || cookie === 'en') return cookie;
  const first = (acceptLanguage ?? '').split(',')[0]?.trim().toLowerCase() ?? '';
  return first.startsWith('ja') ? 'ja' : 'en';
}

export function format(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
