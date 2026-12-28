"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { pictureFor } from "@/components/app/CardArt";
import { useDeck } from "@/components/app/DeckProvider";
import { PictureCard, ReadingCard } from "@/components/card/Cards";
import { useClipPlayer, type Clip } from "@/components/voice/useClipPlayer";
import { canSpeakOnDevice, deviceClip } from "@/lib/client/device-voice";
import { mark } from "@/lib/client/guide";
import { playSfx, setSfxOn, sfxOn } from "@/lib/client/sfx";
import { errorText, useApi } from "@/lib/client/use-api";
import { useT } from "@/lib/i18n/client";
import { spanAt } from "@/lib/word-spans";
import type { Card } from "@/lib/types";
import styles from "@/components/app/pages.module.css";
import own from "./play.module.css";

function shuffled<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Prepared = { clips: Map<string, Clip>; pictures: Record<string, string> };

// The picture cards lie a little crooked on the table, as they do on the floor at a real game.
const TILT = [-5, 3, -2, 4, 2, -4, 5, -3];
const DROP = [0, 6, -4, 3, -2, 5, -5, 2];

/**
 * Fetch every clip and every approved photo and keep them in memory, so the game survives a
 * dropped connection.
 */
async function prepare(
  cards: Card[],
  fetchClip: (c: Card) => Promise<Clip>,
  photoOf: (c: Card) => string | null,
  onEach: () => void,
): Promise<Prepared> {
  const clips = new Map<string, Clip>();
  const pictures: Record<string, string> = {};
  const keep = async (url: string, what: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${what} ${res.status}`);
    return URL.createObjectURL(await res.blob());
  };
  let next = 0;
  async function worker() {
    while (next < cards.length) {
      const card = cards[next++];
      const clip = await fetchClip(card);
      if (clip.url) clip.url = await keep(clip.url, 'audio');
      clips.set(card.id, clip);
      // A photo that fails to load leaves its card without a picture; the game still runs.
      const photo = photoOf(card);
      if (photo) await keep(photo, 'photo').then((u) => (pictures[card.id] = u), () => {});
      onEach();
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  return { clips, pictures };
}

/** Opens over the page, where the browser keeps Tab, screen readers and Escape inside it. */
function openTable(d: HTMLDialogElement | null) {
  d?.showModal();
  d?.focus(); // the table itself, so that Space is still the next card and not the first button
  return () => d?.close();
}

/** The table is gone: a screen reader goes on with who won. */
const toEnding = (el: HTMLElement | null) => el?.focus({ preventScroll: true });

const dropBlobs = (p: Prepared | null) => {
  p?.clips.forEach((c) => c.url?.startsWith('blob:') && URL.revokeObjectURL(c.url));
  Object.values(p?.pictures ?? {}).forEach((u) => u.startsWith('blob:') && URL.revokeObjectURL(u));
};

export function PlayPage() {
  const t = useT();
  const api = useApi();
  const { deckId, deck, cards, readings, photos, nameOf } = useDeck();
  const approved = useMemo(
    () => cards.filter((c) => c.approved_at && c.text.trim()),
    [cards],
  );
  const [ready, setReady] = useState<Prepared | null>(null);
  const clips = ready?.clips ?? null;
  const [done, setDone] = useState(0);
  const [preparing, setPreparing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [order, setOrder] = useState<Card[]>([]);
  const [index, setIndex] = useState(-1);
  const [revealed, setRevealed] = useState(false);
  const [playersText, setPlayersText] = useState("");
  const [players, setPlayers] = useState<string[]>([]);
  const [takenBy, setTakenBy] = useState<Record<string, string>>({});
  // Read once on the client; the checkbox only shows during a game, never in the server HTML.
  const [sound, setSound] = useState(() => typeof window !== 'undefined' && sfxOn());
  const book = readings.map((r) => ({
    surface: r.surface,
    reading: r.reading,
  }));

  const current = index >= 0 && index < order.length ? order[index] : null;
  const clip = current ? (clips?.get(current.id) ?? null) : null;
  const player = useClipPlayer(clip);
  const { prime } = player;
  const span =
    clip && player.nowMs !== null ? spanAt(clip.spans, player.nowMs) : null;
  const autoplay = useRef(false);
  const byTab = useRef(false);

  useEffect(() => () => dropBlobs(ready), [ready]);

  async function getReady() {
    setPreparing(true);
    setProblem(null);
    setDone(0);
    try {
      const out = await prepare(
        approved,
        (c) =>
          api.voice(deckId, { cardId: c.id }).catch((e) => {
            if (!canSpeakOnDevice(deck!.lang)) throw e;
            return deviceClip(c.text, book, deck!.lang);
          }),
        // Only photos the teacher approved, as on the print sheets.
        (c) => (c.photo_state === 'approved' ? (photos[c.id] ?? null) : null),
        () => setDone((n) => n + 1),
      );
      setReady(out);
    } catch (e) {
      setProblem(errorText(t, e));
    } finally {
      setPreparing(false);
    }
  }

  const go = useCallback(
    (i: number, total: number) => {
      prime();
      autoplay.current = true;
      setRevealed(false);
      setIndex(i);
      if (i < total) playSfx("deal", { pan: -0.2 });
    },
    [prime],
  );

  function begin() {
    const names = playersText
      .split(/[,、，\n]/)
      .map((n) => n.trim())
      .filter(Boolean)
      .slice(0, 8);
    const deckOrder = shuffled(approved);
    mark(deckId, 'played');
    setPlayers(names);
    setTakenBy({});
    setOrder(deckOrder);
    go(0, deckOrder.length);
  }

  function reveal() {
    if (revealed) return;
    setRevealed(true);
    playSfx("reveal", { pan: 0.25 });
  }

  function credit(name: string) {
    if (!current) return;
    setTakenBy((m) => ({ ...m, [current.id]: name }));
    setRevealed(true);
    const i = players.indexOf(name);
    playSfx("slap", {
      pan: players.length > 1 ? -0.6 + (1.2 * i) / (players.length - 1) : 0,
    });
  }

  // Read each card as it comes up.
  useEffect(() => {
    if (!clip || !autoplay.current) return;
    autoplay.current = false;
    const cue = setTimeout(() => playSfx("cue"), 380);
    const timer = setTimeout(() => void player.play(), 1050);
    return () => {
      clearTimeout(cue);
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clip?.key, index]);

  useEffect(() => {
    if (index < 0) return;
    const onPointer = () => {
      byTab.current = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") byTab.current = true;
      const on = e.target instanceof Element ? e.target : null;
      if (on?.matches("input, textarea")) return;
      // A button reached with Tab keeps its own Space and Enter. One that was clicked does not:
      // after a click on the winner's name, Space is the next card.
      if ((e.key === " " || e.key === "Enter") && byTab.current && on?.matches("button")) return;
      if (e.key === " " || e.key === "ArrowRight") {
        e.preventDefault();
        if (index < order.length) go(index + 1, order.length);
      } else if (e.key === "r" || e.key === "R") {
        void player.play();
      } else if (e.key === "Enter") {
        e.preventDefault();
        reveal();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go, index, order.length, player, revealed]);

  // The end of the game: a flourish once.
  const ended = index >= 0 && index >= order.length && order.length > 0;
  useEffect(() => {
    if (ended) playSfx("fanfare");
  }, [ended]);

  if (index < 0 || !clips) {
    return (
      <div className={own.introWrap}>
        <div className={own.intro}>
          <h2 className={styles.h2}>{t("play.title")}</h2>
          <p className={styles.lede}>{t("play.lede")}</p>
          {!clips ? (
            <>
              <button
                className="btn btn-solid btn-big"
                disabled={preparing || !approved.length}
                onClick={getReady}
              >
                {preparing
                  ? t("play.progress", { n: done, total: approved.length })
                  : t("play.prepare")}
              </button>
              {preparing && (
                <span className={own.prep} aria-hidden>
                  <span
                    style={{
                      width: `${(done / Math.max(1, approved.length)) * 100}%`,
                    }}
                  />
                </span>
              )}
            </>
          ) : (
            <>
              <p className={styles.ok}>{t("play.ready", { n: clips.size })}</p>
              <label className={`field ${own.players}`}>
                <span>{t("play.players")}</span>
                <input
                  className="input"
                  value={playersText}
                  onChange={(e) => setPlayersText(e.target.value)}
                />
                <small>{t("play.playersHint")}</small>
              </label>
              <button className="btn btn-solid btn-big" onClick={begin} autoFocus>
                {t("play.start")}
              </button>
              <p className={own.keys}>{t("play.keys")}</p>
            </>
          )}
          {!approved.length && <p className="muted">{t("print.onlyApproved")}</p>}
          {problem && <p role="alert" className={styles.problem}>{problem}</p>}
        </div>
        {approved.length > 0 && (
          <figure className={own.spread} aria-hidden>
            {approved.slice(0, 8).map((c, i) => {
              // Only photos the teacher approved, as in the game itself.
              const p = pictureFor(deck!, c, c.photo_state === "approved" ? photos : {});
              return (
                <div
                  key={c.id}
                  className={own.spreadCard}
                  style={{ "--r": `${TILT[i]}deg`, "--y": `${DROP[i]}px` } as React.CSSProperties}
                >
                  <PictureCard lang={deck!.lang} letter={c.letter} photoUrl={p.photoUrl} art={p.art} face={deck!.card_face} />
                </div>
              );
            })}
            <figcaption>{t("play.cards", { n: approved.length })}</figcaption>
          </figure>
        )}
      </div>
    );
  }

  if (!current) {
    const tally = players
      .map((name) => ({
        name,
        n: Object.values(takenBy).filter((v) => v === name).length,
      }))
      .sort((a, b) => b.n - a.n);
    const top = tally[0]?.n ?? 0;
    const winners = tally.filter((x) => x.n === top && top > 0);
    return (
      <div className={own.intro} ref={toEnding} tabIndex={-1} style={{ outline: "none" }}>
        <Confetti />
        <p className={own.end}>{t("play.end")}</p>
        {winners.length > 0 && (
          <p className={own.winner}>
            {winners.length > 1
              ? t("play.tie")
              : t("play.winner", { name: winners[0].name })}
          </p>
        )}
        {tally.length > 0 && (
          <ol className={own.tally}>
            {tally.map((x) => (
              <li key={x.name} data-top={x.n === top && top > 0}>
                <span>{x.name}</span>
                <b className="num">{t("play.cards", { n: x.n })}</b>
              </li>
            ))}
          </ol>
        )}
        <button className="btn btn-solid btn-big" onClick={begin}>
          {t("play.shuffle")}
        </button>
      </div>
    );
  }

  const pic = pictureFor(deck!, current, ready?.pictures ?? {});
  return (
    <dialog
      ref={openTable}
      tabIndex={-1}
      className={own.overlay}
      aria-label={t("play.title")}
      onCancel={() => setIndex(-1)}
    >
      <div className={own.stage}>
        <p className={`num ${own.count}`}>
          {t("play.progress", { n: index + 1, total: order.length })}
        </p>
        <div className={own.table}>
          <div className={own.reader} key={current.id}>
            <ReadingCard
              lang={deck!.lang}
              letter={current.letter}
              text={current.text}
              readings={book}
              author={current.pen_name || nameOf(current.author_id)}
              face={deck!.card_face}
              now={span ? { start: span.start, end: span.end } : null}
            />
          </div>
          <div
            className={`${own.picture} ${revealed ? own.shown : ""}`}
            aria-hidden={!revealed}
          >
            <PictureCard
              lang={deck!.lang}
              letter={current.letter}
              photoUrl={pic.photoUrl}
              art={pic.art}
              face={deck!.card_face}
            />
          </div>
        </div>
        <div className={own.controls}>
          <button className="btn" onClick={() => void player.play()}>
            {t("play.again")}
          </button>
          <button className="btn" onClick={reveal} aria-disabled={revealed}>
            {t("play.reveal")}
          </button>
          <button
            className="btn btn-ink btn-big"
            onClick={() => go(index + 1, order.length)}
          >
            {t("play.next")}
          </button>
        </div>
        {players.length > 0 && (
          <div className={own.who}>
            <span>{t("play.whoTook")}</span>
            {players.map((name) => (
              <button
                key={name}
                className={own.player}
                aria-pressed={takenBy[current.id] === name}
                onClick={() => credit(name)}
              >
                {name}
                <b className="num">
                  {Object.values(takenBy).filter((v) => v === name).length}
                </b>
              </button>
            ))}
          </div>
        )}
        <label className={own.sound}>
          <input
            type="checkbox"
            checked={sound}
            onChange={(e) => {
              setSound(e.target.checked);
              setSfxOn(e.target.checked);
            }}
          />
          {t("play.sound")}
        </label>
      </div>
      <button
        className={own.quit}
        onClick={() => setIndex(-1)}
        aria-label={t("common.close")}
      >
        ×
      </button>
    </dialog>
  );
}

/** Paper squares in the deck's colours, falling once. Skipped when motion is reduced (CSS). */
function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 9) * 0.11,
        dur: 2.2 + ((i * 13) % 10) / 10,
        rot: (i * 47) % 360,
        color: [
          "#c63f2a",
          "#24201b",
          "#e2b23c",
          "#4f7a4a",
          "#7c9cb4",
          "#fbf8f1",
        ][i % 6],
      })),
    [],
  );
  return (
    <div className={own.confetti} aria-hidden>
      {bits.map((b, i) => (
        <i
          key={i}
          style={{
            left: `${b.left}%`,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.dur}s`,
            background: b.color,
            rotate: `${b.rot}deg`,
          }}
        />
      ))}
    </div>
  );
}
