'use client';

import { useEffect, useEffectEvent, useId, useMemo, useRef, useState } from 'react';
import { useT } from '@/lib/i18n/client';
import { isValidReading, tidyReading, type Lang, type ReadingEntry } from '@/lib/reading-book';
import { spokenLine } from '@/lib/word-spans';
import { useClipPlayer, type Clip } from './useClipPlayer';
import styles from './voice.module.css';

type Span = Clip['spans'][number];
const NO_SPANS: Span[] = [];

export type CardVoiceProps = {
  lang: Lang;
  text: string;
  /** The reading the author wrote on a Japanese card, if any. */
  yomi?: string;
  readings: ReadingEntry[];
  /** Voice the card with the reading book as it is now. */
  getClip: (text: string, readings: ReadingEntry[], yomi: string) => Promise<Clip>;
  /** Save a reading to the town's book. Throws with a message the writer can read. */
  onTeach?: (surface: string, reading: string) => Promise<void>;
  /** How many other cards in the deck contain this surface. */
  othersUsing?: (surface: string) => number;
  /** Called when the clip changes (e.g. to show the word being read on the card). */
  onNow?: (span: { start: number; end: number } | null) => void;
  /** The card in kana as the voice reads it, once it has been voiced. */
  onHeard?: (line: string | null) => void;
  autoPlayAfterTeach?: boolean;
  hideHint?: boolean;
  /** A reading to offer as a tap-to-fill chip (the guided demo), with its label. */
  suggestion?: { surface: string; reading: string; label: string };
  /** Tells the parent which step the writer is on: listen, pick, teach, done. */
  onStep?: (step: 'listen' | 'pick' | 'teach' | 'done') => void;
};

function PlayIcon({ playing }: { playing: boolean }) {
  return playing ? (
    <svg viewBox="0 0 18 18" aria-hidden>
      <rect x="3" y="3" width="4.5" height="12" rx="1" fill="currentColor" />
      <rect x="10.5" y="3" width="4.5" height="12" rx="1" fill="currentColor" />
    </svg>
  ) : (
    <svg viewBox="0 0 18 18" aria-hidden>
      <path d="M5 2.8 L15.5 9 L5 15.2 Z" fill="currentColor" />
    </svg>
  );
}

export function CardVoice({ lang, text, yomi = '', readings, getClip, onTeach, othersUsing, onNow, onHeard, autoPlayAfterTeach = true, hideHint, suggestion, onStep }: CardVoiceProps) {
  const t = useT();
  /** The clip, and the wording and reading book it was voiced for. */
  const [voiced, setVoiced] = useState<{ for: string; clip: Clip } | null>(null);
  /** The writer asked to hear the card: voice it if need be, then play it. */
  const [wanted, setWanted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<{ from: number; to: number } | null>(null);
  const [surface, setSurface] = useState('');
  const [reading, setReading] = useState('');
  const [fixError, setFixError] = useState<string | null>(null);
  const loudId = useId();
  const [saving, setSaving] = useState(false);
  const [taught, setTaught] = useState<{ surface: string; reading: string; others: number } | null>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const wordRow = useRef<HTMLDivElement>(null);

  // A new wording or a new reading book means a new clip.
  const bookKey = useMemo(() => readings.map((r) => `${r.surface}=${r.reading}`).join('|'), [readings]);
  const clipFor = `${text}\u0000${yomi}\u0000${bookKey}`;
  const clip = voiced?.for === clipFor ? voiced.clip : null;
  const loading = wanted && !clip;
  const player = useClipPlayer(clip);
  const [shownFor, setShownFor] = useState(clipFor);
  if (shownFor !== clipFor) {
    setShownFor(clipFor);
    setPicked(null);
  }

  const spans = clip?.spans ?? NO_SPANS;
  const current = player.playing && player.nowMs !== null ? spanIndexAt(spans, player.nowMs) : -1;

  useEffect(() => {
    onNow?.(current >= 0 ? { start: spans[current].start, end: spans[current].end } : null);
  }, [current, spans, onNow]);

  useEffect(() => {
    onHeard?.(clip && lang === 'ja' ? spokenLine(text, clip.spans) || null : null);
  }, [clip, lang, text, onHeard]);

  // Voicing a card and playing it both take a moment: one step at a time until it is heard.
  const step = useEffectEvent(async (): Promise<Clip | null> => {
    if (!clip) return getClip(text, readings, yomi);
    await player.play();
    return null;
  });
  useEffect(() => {
    if (!wanted) return;
    step().then(
      (made) => (made ? setVoiced({ for: clipFor, clip: made }) : setWanted(false)),
      (e) => {
        setWanted(false);
        setError(e instanceof Error && e.message ? e.message : t('voice.error'));
      },
    );
  }, [wanted, clip, clipFor, t]);

  function onPlay() {
    if (loading) return;
    if (player.playing) {
      player.stop();
    } else if (clip) {
      void player.play();
    } else {
      player.prime();
      setError(null);
      setWanted(true);
    }
  }

  /** What the voice says for a stretch of words now, in the spelling a reading is written in. */
  const says = (from: number, to: number) =>
    spans
      .slice(from, to + 1)
      .map((s, i) => (from + i === to && s.stem ? s.stem.says : (s.says ?? '')))
      .join(lang === 'ja' ? '' : ' ')
      .trim();

  // The form opens with how the voice says the word now, ready to be changed or typed over.
  function choose(from: number, to: number) {
    setPicked({ from, to });
    setSurface(text.slice(spans[from].start, spans[to].stem?.end ?? spans[to].end).trim());
    setReading(says(from, to));
  }

  function pick(i: number) {
    setTaught(null);
    setFixError(null);
    choose(i, i);
  }

  /** Shuts the form without teaching, and puts the keyboard back on the word. */
  function leave() {
    const word = wordRow.current?.querySelectorAll('button')[picked?.from ?? 0];
    setPicked(null);
    word?.focus();
  }

  function widen(delta: 1 | -1) {
    if (!picked) return;
    choose(picked.from, Math.min(spans.length - 1, Math.max(picked.from, picked.to + delta)));
  }

  function hearPicked() {
    if (!picked) return;
    const from = spans[picked.from].timeMs;
    const next = spans[picked.to + 1];
    void player.playRange(Math.max(0, from - 60), next ? next.timeMs : clip?.durationMs);
  }

  async function teach() {
    const s = surface.trim();
    const r = tidyReading(lang, reading);
    if (!s || !text.includes(s)) {
      setFixError(t('common.error'));
      return;
    }
    if (!isValidReading(lang, r)) {
      setFixError(lang === 'ja' ? t('fix.badReading.ja') : t('fix.badReading.en'));
      return;
    }
    if (!onTeach) return;
    player.prime();
    setSaving(true);
    setFixError(null);
    try {
      await onTeach(s, r);
      setTaught({ surface: s, reading: r, others: othersUsing?.(s) ?? 0 });
      setPicked(null);
      playButton.current?.focus({ preventScroll: true }); // the form it was in is gone
      // The parent has passed the new book by now, so this voices the card with it.
      setWanted(autoPlayAfterTeach);
    } catch (e) {
      setFixError(e instanceof Error && e.message ? e.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  const stage: 'listen' | 'pick' | 'teach' | 'done' = taught ? 'done' : picked ? 'teach' : clip ? 'pick' : 'listen';
  useEffect(() => {
    onStep?.(stage);
  }, [stage, onStep]);

  const unchanged = !!picked && reading.trim() === says(picked.from, picked.to);
  const guesses = spans.some((s) => s.guess);

  return (
    <div className={lang === 'en' ? styles.en : undefined}>
      <div className={styles.line}>
        <button ref={playButton} type="button" className={styles.play} onClick={onPlay} aria-disabled={loading} aria-label={player.playing ? t('voice.stop') : t('voice.play')}>
          <PlayIcon playing={player.playing} />
        </button>
        <div ref={wordRow} className={styles.words} lang={lang}>
          {clip ? (
            renderWords(text, spans, current, picked, onTeach ? pick : undefined)
          ) : (
            <span style={{ color: 'var(--ink)' }}>{loading ? t('voice.loading') : text.replace(/\s+\/\s+/g, ' ')}</span>
          )}
        </div>
      </div>
      {error ? <p role="alert" className={styles.error}>{error}</p> : null}
      {clip?.device ? <p className={styles.hint}>{t('voice.device')}</p> : null}
      {!hideHint && clip && onTeach && !picked && !taught ? <p className={styles.hint}>{guesses ? t('voice.guess') : t('voice.tapToFix')}</p> : null}

      {picked ? (
        <div className={styles.bubble} style={{ marginTop: 14 }} onKeyDown={(e) => e.key === 'Escape' && !e.nativeEvent.isComposing && leave()}>
          <div className={styles.heard}>
            <span>{t('fix.heard')}</span>
            <button type="button" className="btn btn-small" onClick={hearPicked}>
              <PlayIcon playing={false} /> {says(picked.from, picked.to) || surface}
            </button>
            {picked.to < spans.length - 1 ? (
              <button type="button" className="btn btn-small btn-quiet" onClick={() => widen(1)}>
                {t('fix.widen')}
              </button>
            ) : null}
            {picked.to > picked.from ? (
              <button type="button" className="btn btn-small btn-quiet" onClick={() => widen(-1)}>
                {t('fix.narrow')}
              </button>
            ) : null}
          </div>
          <p className={styles.q}>{renderQuestion(t('fix.question', { surface: '\u0000' }), surface)}</p>
          {suggestion && surface.includes(suggestion.surface) && reading !== suggestion.reading ? (
            <button type="button" className={`chip ${styles.suggest}`} onClick={() => setReading(suggestion.reading)}>
              {suggestion.label} <b>{suggestion.reading}</b>
            </button>
          ) : null}
          <div className={styles.row}>
            <input
              className={`input input-card ${styles.input}`}
              lang={lang}
              value={reading}
              onChange={(e) => setReading(e.target.value)}
              placeholder={lang === 'ja' ? t('fix.placeholder.ja') : t('fix.placeholder.en')}
              aria-label={t('book.reading')}
              aria-describedby={lang === 'en' ? loudId : undefined}
              key={`${picked.from}-${picked.to}`}
              autoFocus
              autoCapitalize="off"
              autoComplete="off"
              spellCheck={false}
              onFocus={(e) => e.target.select()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing && !unchanged) void teach();
              }}
            />
            <button type="button" className="btn btn-solid" onClick={teach} disabled={saving || unchanged || !reading.trim()}>
              {t('fix.teach')}
            </button>
            {lang === 'en' ? <p id={loudId} className={styles.hint}>{t('fix.loud')}</p> : null}
          </div>
          {fixError ? <p role="alert" className={styles.error}>{fixError}</p> : null}
        </div>
      ) : null}

      {taught ? (
        <div className={styles.done} style={{ marginTop: 14 }} role="status">
          <p>{t('fix.done', { surface: taught.surface, reading: taught.reading })}</p>
          <p className="muted" style={{ fontSize: '0.875rem', marginTop: 4 }}>
            {taught.others > 0 ? t('fix.others', { n: taught.others, surface: taught.surface }) : t('fix.othersNone')}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function spanIndexAt(spans: Span[], ms: number): number {
  let idx = -1;
  for (let i = 0; i < spans.length; i++) {
    if (spans[i].timeMs <= ms) idx = i;
    else break;
  }
  return idx;
}

/** The question with the surface in bold, whatever the language puts around it. */
function renderQuestion(template: string, surface: string) {
  const [before, after] = template.split('\u0000');
  return (
    <>
      {before}
      <b>{surface}</b>
      {after}
    </>
  );
}

function renderWords(
  text: string,
  spans: Span[],
  current: number,
  picked: { from: number; to: number } | null,
  onPick?: (i: number) => void,
) {
  const out: React.ReactNode[] = [];
  let at = 0;
  spans.forEach((s, i) => {
    if (s.start > at) out.push(text.slice(at, s.start).replace(/\s+\/\s+/g, ' '));
    const isPicked = picked && i >= picked.from && i <= picked.to;
    const cls = [styles.word, i === current ? styles.now : '', isPicked ? styles.picked : '', s.taught ? styles.taught : s.guess ? styles.guess : ''].join(' ');
    out.push(
      onPick ? (
        <button key={i} type="button" className={cls} onClick={() => onPick(i)}>
          {s.text}
        </button>
      ) : (
        <span key={i} className={cls}>
          {s.text}
        </span>
      ),
    );
    at = Math.max(at, s.end);
  });
  if (at < text.length) out.push(text.slice(at));
  return out;
}
