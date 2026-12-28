'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '@/lib/i18n/client';
import { isValidReading, type Lang, type ReadingEntry } from '@/lib/reading-book';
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
  const [clip, setClip] = useState<Clip | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<{ from: number; to: number } | null>(null);
  const [surface, setSurface] = useState('');
  const [reading, setReading] = useState('');
  const [fixError, setFixError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [taught, setTaught] = useState<{ surface: string; reading: string; others: number } | null>(null);
  const wantPlay = useRef(false);
  const player = useClipPlayer(clip);

  const bookKey = useMemo(() => readings.map((r) => `${r.surface}=${r.reading}`).join('|'), [readings]);
  // A new wording or a new reading book means a new clip: reset while rendering, not after.
  const clipFor = `${text}\u0000${yomi}\u0000${bookKey}`;
  const [shownFor, setShownFor] = useState(clipFor);
  if (shownFor !== clipFor) {
    setShownFor(clipFor);
    setClip(null);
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

  // Play once the clip that was asked for arrives.
  useEffect(() => {
    if (clip && wantPlay.current) {
      wantPlay.current = false;
      void player.play();
    }
  }, [clip, player]);

  async function ensureClip(): Promise<Clip | null> {
    if (clip) return clip;
    setLoading(true);
    setError(null);
    try {
      const c = await getClip(text, readings, yomi);
      setClip(c);
      return c;
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : t('voice.error'));
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function onPlay() {
    if (player.playing) {
      player.stop();
      return;
    }
    if (clip) {
      void player.play();
      return;
    }
    wantPlay.current = true;
    await ensureClip();
  }

  /** What the voice says for a stretch of words now, in the spelling a reading is written in. */
  const says = (from: number, to: number) =>
    spans
      .slice(from, to + 1)
      .map((s) => s.says ?? '')
      .join(lang === 'ja' ? '' : ' ')
      .trim();

  // The form opens with how the voice says the word now, ready to be changed or typed over.
  function choose(from: number, to: number) {
    setPicked({ from, to });
    setSurface(text.slice(spans[from].start, spans[to].end).trim());
    setReading(says(from, to));
  }

  function pick(i: number) {
    setTaught(null);
    setFixError(null);
    choose(i, i);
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
    const r = reading.trim();
    if (!s || !text.includes(s)) {
      setFixError(t('common.error'));
      return;
    }
    if (!isValidReading(lang, r)) {
      setFixError(lang === 'ja' ? t('fix.badReading.ja') : t('fix.badReading.en'));
      return;
    }
    if (!onTeach) return;
    setSaving(true);
    setFixError(null);
    try {
      await onTeach(s, r);
      setTaught({ surface: s, reading: r, others: othersUsing?.(s) ?? 0 });
      setPicked(null);
      wantPlay.current = autoPlayAfterTeach;
    } catch (e) {
      setFixError(e instanceof Error && e.message ? e.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  // After a reading is taught the parent passes the new book; fetch and play the new clip.
  useEffect(() => {
    if (wantPlay.current && !clip && !loading) void ensureClip();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clip, loading]);

  const step: 'listen' | 'pick' | 'teach' | 'done' = taught ? 'done' : picked ? 'teach' : clip ? 'pick' : 'listen';
  useEffect(() => {
    onStep?.(step);
  }, [step, onStep]);

  const unchanged = !!picked && reading.trim() === says(picked.from, picked.to);
  const guesses = spans.some((s) => s.guess);

  return (
    <div className={lang === 'en' ? styles.en : undefined}>
      <div className={styles.line}>
        <button type="button" className={styles.play} onClick={onPlay} disabled={loading} aria-label={player.playing ? t('voice.stop') : t('voice.play')}>
          <PlayIcon playing={player.playing} />
        </button>
        <div className={styles.words} lang={lang}>
          {clip ? (
            renderWords(text, spans, current, picked, onTeach ? pick : undefined)
          ) : (
            <span style={{ color: 'var(--ink)' }}>{loading ? t('voice.loading') : text.replace(/\s+\/\s+/g, ' ')}</span>
          )}
        </div>
      </div>
      {error ? <p className={styles.error}>{error}</p> : null}
      {clip?.device ? <p className={styles.hint}>{t('voice.device')}</p> : null}
      {!hideHint && clip && onTeach && !picked && !taught ? <p className={styles.hint}>{guesses ? t('voice.guess') : t('voice.tapToFix')}</p> : null}

      {picked ? (
        <div className={styles.bubble} style={{ marginTop: 14 }}>
          <div className={styles.heard}>
            <span>{t('fix.heard')}</span>
            <button type="button" className="btn btn-small" onClick={hearPicked}>
              ▶ {text.slice(spans[picked.from].start, spans[picked.to].end)}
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
          </div>
          {fixError ? <p className={styles.error}>{fixError}</p> : null}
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
    if (s.start > at) out.push(<span key={`g${i}`} className={styles.gap}>{text.slice(at, s.start).replace(/\s+\/\s+/g, ' ')}</span>);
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
  if (at < text.length) out.push(<span key="tail" className={styles.gap}>{text.slice(at)}</span>);
  return out;
}
