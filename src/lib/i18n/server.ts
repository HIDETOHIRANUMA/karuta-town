import 'server-only';
import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { LANG_COOKIE, pickLang, type UiLang } from './lang';
import type { MessageKey } from './messages';
import { makeT } from './t';

export async function getLang(): Promise<UiLang> {
  const [c, h] = await Promise.all([cookies(), headers()]);
  return pickLang(c.get(LANG_COOKIE)?.value, h.get('accept-language'));
}

/**
 * The `generateMetadata` of a page: its title, in the visitor's language. When a link inside the
 * app is followed, Next has a screen reader say the new title, and stays silent if it is the same.
 */
export const titled = (key: MessageKey) => async (): Promise<Metadata> => ({ title: makeT(await getLang())(key) });
