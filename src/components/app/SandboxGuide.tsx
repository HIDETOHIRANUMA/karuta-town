'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { sampleFor } from '@/content/sample-decks';
import { mark, useMarks } from '@/lib/client/guide';
import { useT } from '@/lib/i18n/client';
import { useDeck } from './DeckProvider';
import styles from './guide.module.css';

const STEPS = ['hear', 'teach', 'write', 'approve', 'play'] as const;

/**
 * Walks the visitor of a sandbox deck once round the loop: hear a name read wrong, teach it, write
 * a card, approve it, play. One sentence at a time, on whatever page they are; the deck itself
 * says which steps are done, so doing them in another order, or without the guide, is fine.
 */
export function SandboxGuide() {
  const t = useT();
  const path = decodeURIComponent(usePathname());
  const { deckId, deck, me, cards, readings } = useDeck();
  const marks = useMarks(deckId);
  const note = <p className={`page ${styles.note}`}>{t('deck.sandboxEnds')}</p>;
  if (marks.has('closed')) return note;

  const sample = sampleFor(deck!.lang);
  const { surface: word, reading: right, heardAs: wrong } = sample.lesson;
  const letter = sample.cards[0].letter;
  const mine = cards.filter((c) => c.author_id === me?.id);
  const written = mine.filter((c) => c.text.trim());
  const taught = readings.some((r) => r.surface === word);
  const done = [taught || marks.has('heard'), taught, written.length > 0, written.some((c) => c.approved_at), marks.has('played')];
  const at = done.indexOf(false);
  const step = STEPS[at];

  const base = `/d/${deckId}`;
  // The lesson happens at the card's voice: go straight there (the card page looks for #voice).
  const lesson = `${base}/c/${letter}`;
  const place = { hear: lesson, teach: lesson, write: base, approve: `${base}/review`, play: `${base}/play` };
  const label = { hear: t('guide.openCard', { letter }), teach: t('guide.openCard', { letter }), write: t('guide.openBoard'), approve: t('guide.openReview'), play: t('guide.openPlay') };
  const own = step === 'write' ? mine.find((c) => path === `${base}/c/${c.letter}`) : undefined;
  const here = !!step && path === place[step];
  const says = !step ? t('guide.done') : own ? t('guide.write.card', { letter: own.letter }) : t(`guide.${step}.${here ? 'here' : 'go'}`, { letter, word, right, wrong });

  return (
    <>
      <div className={`page ${styles.strip}`}>
        <ol className={styles.steps} aria-hidden>
          {STEPS.map((s, i) => (
            <li key={s} className={done[i] ? styles.done : i === at ? styles.now : undefined}>
              {done[i] ? (
                <svg viewBox="0 0 18 18">
                  <path d="M4 9.6 7.6 13 14 5.6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                i + 1
              )}
            </li>
          ))}
        </ol>
        <p className={styles.says} role="status">
          {says}
        </p>
        {!step ? (
          <Link className="btn btn-solid btn-small" href="/decks/new">
            {t('deck.new')}
          </Link>
        ) : here || own ? null : (
          <Link className="btn btn-solid btn-small" href={place[step] === lesson ? `${lesson}#voice` : place[step]} scroll={place[step] !== lesson}>
            {label[step]}
          </Link>
        )}
        <button type="button" className={styles.close} aria-label={t('common.close')} onClick={() => mark(deckId, 'closed')}>
          ×
        </button>
      </div>
      {note}
    </>
  );
}
