'use client';

import { useCallback, useMemo, useState } from 'react';
import { Art } from '@/components/art/scenes';
import { PictureCard, ReadingCard } from '@/components/card/Cards';
import { CardVoice } from '@/components/voice/CardVoice';
import { RhythmMeter } from '@/components/voice/RhythmMeter';
import { demoClip } from '@/content/demo-clips';
import { KAZAHARA, MAPLE_HOLLOW, type SampleDeck } from '@/content/sample-decks';
import { useLang } from '@/lib/i18n/client';
import { usesSurface, type ReadingEntry } from '@/lib/ssml';
import styles from './landing.module.css';

type Step = 'listen' | 'pick' | 'teach' | 'done';
const STEP_INDEX: Record<Step, number> = { listen: 0, pick: 1, teach: 2, done: 3 };

export function GuidedDemo({ copy }: { copy: { steps: string[]; tabs: { ja: string; en: string }; reset: string; ledes: { ja: string; en: string } } }) {
  const { lang } = useLang();
  const [which, setWhich] = useState<'ja' | 'en'>(lang === 'ja' ? 'ja' : 'en');
  const [run, setRun] = useState(0);
  const deck = which === 'ja' ? KAZAHARA : MAPLE_HOLLOW;
  return (
    <div className={styles.demo}>
      <div className={styles.demoTabs} role="tablist">
        {(['en', 'ja'] as const).map((k) => (
          <button key={k} role="tab" type="button" aria-selected={which === k} className={which === k ? styles.tabOn : styles.tab} onClick={() => { setWhich(k); setRun((r) => r + 1); }}>
            {copy.tabs[k]}
          </button>
        ))}
      </div>
      <DemoDeck key={`${deck.key}-${run}`} deck={deck} steps={copy.steps} lede={copy.ledes[which]} onReset={() => setRun((r) => r + 1)} resetLabel={copy.reset} />
    </div>
  );
}

function DemoDeck({ deck, steps, lede, onReset, resetLabel }: { deck: SampleDeck; steps: string[]; lede: string; onReset: () => void; resetLabel: string }) {
  const { t } = useLang();
  const card = deck.cards[0];
  const [book, setBook] = useState<ReadingEntry[]>(deck.readings);
  const [now, setNow] = useState<{ start: number; end: number } | null>(null);
  const [step, setStep] = useState<Step>('listen');
  const fixed = book.some((r) => r.surface === deck.lesson.surface);

  const getClip = useCallback(
    async (text: string) => demoClip(deck.key, card.letter, fixed, text, deck.lang),
    [deck.key, deck.lang, card.letter, fixed],
  );
  const teach = useCallback(async (surface: string, reading: string) => {
    // The demo knows one lesson; any other reading is still kept, it just has no recording.
    setBook((b) => [...b.filter((r) => r.surface !== surface), { surface, reading }]);
  }, []);
  const others = useCallback((surface: string) => deck.cards.slice(1).filter((c) => usesSurface(c.text, surface, deck.lang)).length, [deck]);
  const suggestion = useMemo(
    () => ({ surface: deck.lesson.surface, reading: deck.lesson.reading, label: deck.lang === 'ja' ? `${deck.place}では：` : `${deck.place} says:` }),
    [deck],
  );

  return (
    <div className={styles.demoBody}>
      <div className={styles.demoCards}>
        <PictureCard lang={deck.lang} letter={card.letter} art={<Art id={card.scene} />} />
        <ReadingCard lang={deck.lang} letter={card.letter} text={card.text} readings={book} author={card.penName} now={now} />
      </div>
      <div className={styles.demoSide}>
        <p className={styles.demoLede}>{lede}</p>
        <ol className={styles.steps}>
          {steps.map((s, i) => (
            <li key={i} className={STEP_INDEX[step] === i ? styles.stepOn : STEP_INDEX[step] > i ? styles.stepDone : undefined}>
              {s}
            </li>
          ))}
        </ol>
        <CardVoice
          lang={deck.lang}
          text={card.text}
          readings={book}
          getClip={getClip}
          onTeach={teach}
          othersUsing={others}
          onNow={setNow}
          suggestion={suggestion}
          onStep={setStep}
          hideHint
        />
        <div className={styles.demoFoot}>
          <RhythmMeter lang={deck.lang} letter={card.letter} text={card.text} yomi={card.yomi} />
          {step === 'done' ? (
            <button type="button" className="btn btn-small btn-quiet" onClick={onReset}>
              {resetLabel}
            </button>
          ) : null}
        </div>
        <div className={styles.book}>
          <span>{t('book.title')}</span>
          {book.map((r) => (
            <span key={r.surface} className={`chip ${r.surface === deck.lesson.surface ? styles.fresh : ''}`}>
              <b>{r.surface}</b>
              <small>{r.reading}</small>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
