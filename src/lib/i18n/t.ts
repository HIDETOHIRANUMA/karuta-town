import { format, type UiLang } from './lang';
import { enSingular, messages, type MessageKey } from './messages';

export type T = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function makeT(lang: UiLang): T {
  const table = messages[lang];
  return (key, vars) => {
    const one = lang === 'en' && vars?.n === 1 ? enSingular[key] : undefined;
    return format(one ?? table[key] ?? messages.en[key], vars);
  };
}
