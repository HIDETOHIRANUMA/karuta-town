import type { Metadata } from 'next';
import { getLang } from '@/lib/i18n/server';
import { makeT } from '@/lib/i18n/t';
import { decodeLetter } from '@/lib/kana';
import { CardEditorPage } from './CardEditorPage';

export async function generateMetadata({ params }: { params: Promise<{ letter: string }> }): Promise<Metadata> {
  const [lang, { letter }] = await Promise.all([getLang(), params]);
  return { title: makeT(lang)('card.title', { letter: decodeLetter(letter) }) };
}

export default CardEditorPage;
