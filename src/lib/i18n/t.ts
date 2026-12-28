import { format, type UiLang } from './lang';
import { messages, type MessageKey } from './messages';

export type T = (key: MessageKey, vars?: Record<string, string | number>) => string;

export function makeT(lang: UiLang): T {
  const table = messages[lang];
  return (key, vars) => format(table[key] ?? messages.en[key], vars);
}
