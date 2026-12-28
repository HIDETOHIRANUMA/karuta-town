'use client';

import { PlanArt } from '@/components/art/plan-scenes';
import { PictureCard, ReadingCard } from '@/components/card/Cards';
import { useClipPlayer, type Clip } from '@/components/voice/useClipPlayer';
import type { LessonStep } from '@/content/lessons';
import type { UiLang } from '@/lib/i18n/lang';
import { spanAt } from '@/lib/word-spans';
import styles from './lessons.module.css';

/** One step of the plan as a pair of cards. The voice reads it from a file made ahead, and each word lights up. */
export function LessonCard({ lang, step, clip, play, stop }: { lang: UiLang; step: LessonStep; clip: Clip; play: string; stop: string }) {
  const player = useClipPlayer(clip, 'none');
  return (
    <div className={styles.pair}>
      <PictureCard lang={lang} letter={step.letter} art={<PlanArt id={step.scene} />} />
      <div className={styles.read}>
        <ReadingCard lang={lang} letter={step.letter} text={step.verse} now={player.nowMs === null ? null : spanAt(clip.spans, player.nowMs)} />
        <button type="button" className={styles.play} aria-label={`${player.playing ? stop : play}: ${step.title}`} onClick={() => (player.playing ? player.stop() : void player.play())}>
          <svg viewBox="0 0 18 18" aria-hidden>
            <path d={player.playing ? 'M3 3 H7.5 V15 H3 Z M10.5 3 H15 V15 H10.5 Z' : 'M5 2.8 L15.5 9 L5 15.2 Z'} fill="currentColor" />
          </svg>
        </button>
      </div>
    </div>
  );
}
