'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { deviceVoice } from '@/lib/client/device-voice';
import type { Lang } from '@/lib/reading-book';
import type { WordSpan } from '@/lib/word-spans';

export type Clip = {
  /** Hash of the sounds in the clip, so it is fetched once per wording and reading book. */
  key: string;
  /** Audio to play, or null when the device's own voice reads the card. */
  url: string | null;
  spans: WordSpan[];
  durationMs: number;
  /** What the device's own voice is asked to say (see lib/client/device-voice.ts). */
  device?: { words: string; lang: Lang };
};

type Run = { key: string | null; playing: boolean; nowMs: number | null };

/**
 * Plays a card, whole or only the stretch of one word ("this is how the voice read it"), and
 * tells the time for the word highlight.
 *
 * Every clip goes through one audio element. Safari lets a page start a sound by itself only
 * on an element that a tap has touched before, so each tap that asks for a clip not yet there
 * calls `prime`.
 *
 * `preload`: 'none' on a page with many clips, which then fetches only those that are played.
 */
export function useClipPlayer(clip: Clip | null, preload: 'auto' | 'none' = 'auto') {
  const audio = useRef<HTMLAudioElement | null>(null);
  const frame = useRef(0);
  /** Goes up whenever a playback starts or ends, so a late start can tell it is no longer wanted. */
  const turn = useRef(0);
  const [run, setRun] = useState<Run>({ key: null, playing: false, nowMs: null });

  const key = clip?.key ?? null;
  const url = clip?.url ?? null;
  const durationMs = clip?.durationMs ?? 0;
  const device = clip?.device;
  // What was playing belongs to the clip it was started for: a new clip starts stopped.
  const mine = run.key === key;

  useEffect(() => {
    const a = new Audio();
    a.preload = preload;
    audio.current = a;
    return () => {
      a.pause();
      a.removeAttribute('src');
      a.load();
    };
  }, [preload]);

  const quiet = useCallback(() => {
    turn.current++;
    cancelAnimationFrame(frame.current);
    audio.current?.pause();
    if (device) window.speechSynthesis.cancel();
  }, [device]);

  const stop = useCallback(() => {
    quiet();
    setRun({ key, playing: false, nowMs: null });
  }, [key, quiet]);

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    if (url) a.src = url;
    a.addEventListener('ended', stop);
    return () => {
      a.removeEventListener('ended', stop);
      quiet();
    };
  }, [url, stop, quiet]);

  const playRange = useCallback(
    async (fromMs = 0, toMs = Infinity) => {
      quiet();
      const mine = turn.current;
      const a = audio.current;
      if (url && a) {
        a.currentTime = fromMs / 1000;
        try {
          await a.play();
        } catch {
          return;
        }
        if (turn.current !== mine) return;
      } else if (device) {
        const said = new SpeechSynthesisUtterance(device.words);
        said.voice = deviceVoice(device.lang);
        said.lang = said.voice?.lang ?? device.lang;
        said.rate = 0.85;
        window.speechSynthesis.speak(said);
      }
      const began = performance.now() - fromMs;
      const end = url ? toMs : Math.min(toMs, durationMs);
      const tick = () => {
        const nowMs = url && a ? a.currentTime * 1000 : performance.now() - began;
        if (nowMs >= end) {
          stop();
          return;
        }
        setRun({ key, playing: true, nowMs });
        frame.current = requestAnimationFrame(tick);
      };
      tick();
    },
    [device, durationMs, key, quiet, stop, url],
  );

  const play = useCallback(() => playRange(0), [playRange]);
  const prime = useCallback(() => {
    if (audio.current && !audio.current.src) audio.current.load();
  }, []);

  return { playing: mine && run.playing, nowMs: mine ? run.nowMs : null, play, playRange, stop, prime };
}
