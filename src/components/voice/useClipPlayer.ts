'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { WordSpan } from '@/lib/word-spans';

export type Clip = {
  /** Hash of the sounds in the clip, so it is fetched once per wording and reading book. */
  key: string;
  /** Audio to play, or null when the device's own voice reads the card. */
  url: string | null;
  spans: WordSpan[];
  durationMs: number;
  /** What the device's own voice is asked to say (see lib/client/device-voice.ts). */
  device?: { words: string; lang: string };
};

type Run = { key: string | null; playing: boolean; nowMs: number | null };

/**
 * One audio element for a card: play it all, or only the stretch of one word
 * ("this is how the voice read it"), with the playback time for the word highlight.
 */
export function useClipPlayer(clip: Clip | null) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const frame = useRef<number | null>(null);
  const until = useRef<number | null>(null);
  const silentStart = useRef<number | null>(null);
  const loop = useRef<() => void>(() => {});
  const [run, setRun] = useState<Run>({ key: null, playing: false, nowMs: null });

  const key = clip?.key ?? null;
  const url = clip?.url ?? null;
  const durationMs = clip?.durationMs ?? 0;
  const device = clip?.device;
  // What was playing belongs to the clip it was started for: a new clip starts stopped.
  const mine = run.key === key;
  const playing = mine && run.playing;
  const nowMs = mine ? run.nowMs : null;

  const stopLoop = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }, []);

  const stop = useCallback(() => {
    stopLoop();
    audioRef.current?.pause();
    if (device) window.speechSynthesis.cancel();
    silentStart.current = null;
    until.current = null;
    setRun({ key, playing: false, nowMs: null });
  }, [device, key, stopLoop]);

  // One frame of the highlight clock. Kept in a ref so the loop can schedule itself.
  useEffect(() => {
    loop.current = () => {
      const a = audioRef.current;
      const t = a ? a.currentTime * 1000 : silentStart.current !== null ? performance.now() - silentStart.current : 0;
      const end = until.current ?? (a ? Infinity : durationMs);
      if (t >= end) {
        stop();
        return;
      }
      setRun({ key, playing: true, nowMs: t });
      frame.current = requestAnimationFrame(() => loop.current());
    };
  });

  useEffect(() => {
    const a = url ? new Audio(url) : null;
    const onEnded = () => stop();
    if (a) {
      a.preload = 'auto';
      a.addEventListener('ended', onEnded);
    }
    audioRef.current = a;
    return () => {
      stopLoop();
      silentStart.current = null;
      until.current = null;
      if (a) {
        a.removeEventListener('ended', onEnded);
        a.pause();
        a.removeAttribute('src');
        a.load();
      }
      if (audioRef.current === a) audioRef.current = null;
    };
  }, [url, stop, stopLoop]);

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
          setRun({ key, playing: false, nowMs: null });
          return;
        }
      } else {
        silentStart.current = performance.now() - fromMs;
        if (device) {
          window.speechSynthesis.cancel();
          const said = new SpeechSynthesisUtterance(device.words);
          said.lang = device.lang;
          said.rate = 0.85;
          window.speechSynthesis.speak(said);
        }
      }
      setRun({ key, playing: true, nowMs: fromMs });
      frame.current = requestAnimationFrame(() => loop.current());
    },
    [device, key, stopLoop],
  );

  const play = useCallback(() => playRange(0), [playRange]);

  return { playing, nowMs, play, playRange, stop };
}
