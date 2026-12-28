import type { ReactNode } from 'react';
import { segmentReadings, type Lang, type ReadingEntry } from '@/lib/reading-book';
import type { CardFace } from '@/lib/types';
import styles from './cards.module.css';

type Piece = { text: string; reading?: string; start: number; end: number };

/** Cut a card into phrases (at spaces) and pieces (reading-book words keep their reading). */
function phrasesOf(text: string, readings: ReadingEntry[], lang: Lang): Piece[][] {
  const phrases: Piece[][] = [[]];
  let at = 0;
  for (const seg of segmentReadings(text, readings, lang)) {
    if (seg.reading) {
      phrases[phrases.length - 1].push({ text: seg.text, reading: seg.reading, start: at, end: at + seg.text.length });
      at += seg.text.length;
      continue;
    }
    // Japanese phrases break at spaces; English verse breaks only where the writer put " / ".
    const splitter = lang === 'ja' ? /([\s\u3000]+)/u : /(\s+\/\s+)/u;
    const isBreak = lang === 'ja' ? /^[\s\u3000]+$/u : /^\s+\/\s+$/u;
    for (const part of seg.text.split(splitter)) {
      if (!part) continue;
      if (isBreak.test(part)) {
        if (phrases[phrases.length - 1].length) phrases.push([]);
      } else {
        phrases[phrases.length - 1].push({ text: part, start: at, end: at + part.length });
      }
      at += part.length;
    }
  }
  return phrases.filter((p) => p.length);
}

/**
 * The largest type that keeps every phrase on one line of the card.
 * Japanese: each phrase is a column, later ones start lower (1.1em, then 2.2em).
 * English: each phrase is a line; the width is the limit.
 */
function verseSize(phrases: Piece[][], lang: Lang): number {
  // An English phrase with a reading under a word gets taller lines, 1.86 against 1.28
  // (see .verseEn .phrase:has(ruby)).
  const withReading = lang === 'en' ? phrases.filter((p) => p.some((x) => x.reading)).length : 0;
  const roomy = 1 + (0.45 * withReading) / Math.max(phrases.length, 1);
  const lengths = phrases.map((p) => [...p.map((x) => x.text).join('')].length);
  if (lang === 'ja') {
    const need = Math.max(...lengths.map((n, i) => n + Math.min(i, 2) * 1.1));
    const byHeight = 115 / (1.06 * need);
    const byWidth = 78 / (1.62 * phrases.length);
    return Math.max(6.5, Math.min(12.6, byHeight, byWidth));
  }
  // A long English line may wrap once; that reads better than tiny type.
  const longest = Math.max(...lengths);
  const byWidth = 200 / Math.max(longest, 1);
  const byHeight = 100 / (1.7 * phrases.length * roomy);
  return Math.max(8, Math.min(10.4, byWidth, byHeight));
}

function renderPiece(p: Piece, now: { start: number; end: number } | null | undefined, key: string): ReactNode {
  const overlaps = now && p.start < now.end && now.start < p.end;
  if (p.reading) {
    return (
      <ruby key={key} className={overlaps ? styles.now : undefined}>
        {p.text}
        <rt>{p.reading}</rt>
      </ruby>
    );
  }
  if (!now || !overlaps) return <span key={key}>{p.text}</span>;
  // Split a plain piece at the edges of the word being read.
  const a = Math.max(now.start, p.start) - p.start;
  const b = Math.min(now.end, p.end) - p.start;
  return (
    <span key={key}>
      {p.text.slice(0, a)}
      <span className={styles.now}>{p.text.slice(a, b)}</span>
      {p.text.slice(b)}
    </span>
  );
}

export type ReadingCardProps = {
  lang: Lang;
  letter: string;
  text: string;
  readings?: ReadingEntry[];
  author?: string | null;
  face?: CardFace;
  /** The word being read right now, as indices into `text`. */
  now?: { start: number; end: number } | null;
  emptyLabel?: string;
  flat?: boolean;
  className?: string;
};

export function ReadingCard({ lang, letter, text, readings = [], author, face = 'mincho', now, emptyLabel, flat, className }: ReadingCardProps) {
  const phrases = text.trim() ? phrasesOf(text, readings, lang) : [];
  const fontSize = phrases.length ? verseSize(phrases, lang) : undefined;
  return (
    <div
      className={[styles.card, styles.reading, lang === 'en' ? styles.en : '', face === 'kyokasho' ? styles.kyokasho : '', flat ? styles.flat : '', className ?? ''].join(' ')}
      lang={lang}
    >
      <div className={styles.inner}>
        <span className={styles.mark} aria-hidden>
          {letter}
        </span>
        {phrases.length ? (
          <p className={lang === 'ja' ? styles.verseJa : styles.verseEn} style={{ fontSize: `${fontSize}cqw` }}>
            {phrases.map((phrase, i) => (
              <span className={styles.phrase} key={i}>
                {phrase.map((p, j) => renderPiece(p, now, `${i}-${j}`))}
              </span>
            ))}
          </p>
        ) : (
          <p className={styles.empty}>{emptyLabel ?? ''}</p>
        )}
        {author ? <span className={styles.author}>{author}</span> : null}
      </div>
    </div>
  );
}

export type PictureCardProps = {
  lang: Lang;
  letter: string;
  photoUrl?: string | null;
  photoAlt?: string;
  art?: ReactNode;
  face?: CardFace;
  flat?: boolean;
  className?: string;
};

export function PictureCard({ lang, letter, photoUrl, photoAlt = '', art, face = 'mincho', flat, className }: PictureCardProps) {
  return (
    <div
      className={[styles.card, styles.picture, face === 'kyokasho' ? styles.kyokasho : '', flat ? styles.flat : '', className ?? ''].join(' ')}
      lang={lang}
    >
      <div className={styles.inner}>
        {photoUrl ? (
          // A presigned S3 URL that changes every hour: next/image would only add a hop.
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.photo} src={photoUrl} alt={photoAlt} />
        ) : art ? (
          <div className={styles.art}>{art}</div>
        ) : (
          <span className={styles.placeholder} aria-hidden>
            {letter}
          </span>
        )}
        <span className={styles.frame} aria-hidden />
        <span className={[styles.bigLetter, lang === 'en' ? styles.bigLetterEn : ''].join(' ')}>{letter}</span>
      </div>
    </div>
  );
}
