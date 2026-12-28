'use client';

import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { frontPage, LANG_COOKIE, type UiLang } from './lang';
import { makeT, type T } from './t';

type LangContext = { lang: UiLang; t: T; setLang: (lang: UiLang) => void };

const Ctx = createContext<LangContext | null>(null);

export function LangProvider({ lang, children }: { lang: UiLang; children: ReactNode }) {
  const setLang = useCallback((next: UiLang) => {
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    const { pathname, hash } = window.location;
    if (pathname === frontPage(lang)) window.location.assign(frontPage(next) + hash);
    else window.location.reload();
  }, [lang]);
  const value = useMemo(() => ({ lang, t: makeT(lang), setLang }), [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang(): LangContext {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLang() outside <LangProvider>');
  return v;
}

export function useT(): T {
  return useLang().t;
}
