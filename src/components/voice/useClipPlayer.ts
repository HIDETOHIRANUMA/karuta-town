'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type Clip = {
  /** Content hash of the SSML, so a clip is fetched once per wording and reading book. */
  key: string;
  /** Audio to play. Null plays the word timings silently (only used while designing). */
  url: string | null;
  spans: { start: number; end: number; timeMs: number; text: string }[];
  durationMs: number;
};

/**
 * One audio element for a card: play it all, or only the stretch of one word
 * ("this is how the voice read it"), with the playback time for the word highlight.
 */
export function useClipPlayer(clip: Clip | null) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const frame = useRef<number | null>(null);
  const until = useRef<number | null>(null);
  const silentStart = useRef<number | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);

  const stopLoop = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  };

  const stop = useCallback(() => {
    stopLoop();
    audioRef.current?.pause();
    silentStart.current = null;
    until.current = null;
    setPlaying(false);
    setNowMs(null);
  }, []);

  useEffect(() => {
    stop();
    if (!clip?.url) {
      audioRef.current = null;
      return;
    }
    const a = new Audio(clip.url);
    a.preload = 'auto';
    a.addEventListener('ended', () => stop());
    audioRef.current = a;
    return () => {
      a.pause();
      a.src = '';
    };
  }, [clip?.key, clip?.url, stop]);

  const tick = useCallback(() => {
    const a = audioRef.current;
    const t = a ? a.currentTime * 1000 : silentStart.current !== null ? performance.now() - silentStart.current : 0;
    setNowMs(t);
    const end = until.current ?? (a ? Infinity : clip?.durationMs ?? 0);
    if (t >= end) {
      stop();
      return;
    }
    frame.current = requestAnimationFrame(tick);
  }, [clip?.durationMs, stop]);

  const playRange = useCallback(
    async (fromMs = 0, toMs?: number) => {
      stopLoop();
      until.current = toMs ?? null;
      const a = audioRef.current;
      if (a) {
        a.currentTime = fromMs / 1000;
        try {
          await a.play();
        } catch {
          setPlaying(false);
          return;
        }
      } else {
        silentStart.current = performance.now() - fromMs;
      }
      setPlaying(true);
      frame.current = requestAnimationFrame(tick);
    },
    [tick],
  );

  useEffect(() => () => stopLoop(), []);

  return { playing, nowMs, play: () => playRange(0), playRange, stop };
}
