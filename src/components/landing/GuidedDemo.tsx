'use client';

import { useCallback, useMemo, useState } from 'react';
import { Art } from '@/components/art/scenes';
import { PictureCard, ReadingCard } from '@/components/card/Cards';
import { CardVoice } from '@/components/voice/CardVoice';
import { RhythmMeter } from '@/components/voice/RhythmMeter';
import type { Clip } from '@/components/voice/useClipPlayer';
import { demoClip } from '@/content/demo-clips';
import { KAZAMINE, MAPLE_HOLLOW, type SampleDeck } from '@/content/sample-decks';
import { checkCard } from '@/lib/card-check';
import { canSpeakOnDevice, deviceClip } from '@/lib/client/device-voice';
import { useLang } from '@/lib/i18n/client';
import { usesSurface, type ReadingEntry } from '@/lib/reading-book';
import styles from './landing.module.css';

type Step = 'listen' | 'pick' | 'teach' | 'done';
const STEP_INDEX: Record<Step, number> = { listen: 0, pick: 1, teach: 2, done: 3 };

export function GuidedDemo({ copy }: { copy: { steps: string[]; tabs: { ja: string; en: string }; reset: string; ledes: { ja: string; en: string } } }) {
  const { lang } = useLang();
  const [which, setWhich] = useState<'ja' | 'en'>(lang === 'ja' ? 'ja' : 'en');
  const [run, setRun] = useState(0);
  const deck = which === 'ja' ? KAZAMINE : MAPLE_HOLLOW;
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
  const [heard, setHeard] = useState<string | null>(null);

  // The lesson, before and after, plays from two files made ahead. Any other spelling a
  // visitor teaches is voiced for real, on the spot.
  const getClip = useCallback(
    async (text: string, readings: ReadingEntry[]): Promise<Clip> => {
      const ready = demoClip(deck, readings);
      if (ready) return ready;
      try {
        const res = await fetch('/api/demo/voice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ deck: deck.key, readings }) });
        if (!res.ok) throw new Error(t('voice.error'));
        return await res.json();
      } catch (e) {
        if (!canSpeakOnDevice(deck.lang)) throw e;
        return deviceClip(text, readings, deck.lang);
      }
    },
    [deck, t],
  );
  const teach = useCallback(async (surface: string, reading: string) => {
    setBook((b) => [...b.filter((r) => r.surface !== surface), { surface, reading }]);
  }, []);
  const others = useCallback((surface: string) => deck.cards.slice(1).filter((c) => usesSurface(c.text, surface, deck.lang)).length, [deck]);
  const suggestion = useMemo(
    () => ({ surface: deck.lesson.surface, reading: deck.lesson.reading, label: deck.lang === 'ja' ? `${deck.place}では：` : `${deck.place} says:` }),
    [deck],
  );

  // Karuta's own rule notices the mistake: the み card has to start with み.
  const { problems, startsWith } = checkCard({ lang: deck.lang, letter: card.letter, text: card.text, yomi: card.yomi, heard });
  const astray = step === 'pick' && !now && problems.includes('voice-starts');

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
          onHeard={setHeard}
          suggestion={suggestion}
          onStep={setStep}
          hideHint
        />
        {astray ? (
          <p className={styles.astray} role="status">
            {t('card.problem.voice-starts', { letter: card.letter, heard: startsWith ?? '' })}
          </p>
        ) : null}
        <div className={styles.demoFoot}>
          <RhythmMeter lang={deck.lang} letter={card.letter} text={card.text} yomi={card.yomi} heard={heard} />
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
