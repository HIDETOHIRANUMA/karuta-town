'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { pictureFor } from '@/components/app/CardArt';
import { useDeck } from '@/components/app/DeckProvider';
import { PictureCard, ReadingCard } from '@/components/card/Cards';
import { CardVoice } from '@/components/voice/CardVoice';
import { RhythmMeter } from '@/components/voice/RhythmMeter';
import { sampleFor } from '@/content/sample-decks';
import { checkCard, isPublishable, MAX_CARD_TEXT } from '@/lib/card-check';
import { ApiError } from '@/lib/client/api';
import { canSpeakOnDevice, deviceClip } from '@/lib/client/device-voice';
import { mark } from '@/lib/client/guide';
import { toUploadJpeg } from '@/lib/client/photo';
import { playSfx } from '@/lib/client/sfx';
import { errorText, useApi } from '@/lib/client/use-api';
import { useT } from '@/lib/i18n/client';
import { usesSurface, type ReadingEntry } from '@/lib/reading-book';
import type { Card } from '@/lib/types';
import styles from './editor.module.css';

function decodeLetter(raw: string | string[] | undefined): string {
  const s = Array.isArray(raw) ? raw[0] : raw ?? '';
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export default function CardEditorPage() {
  const t = useT();
  const api = useApi();
  const router = useRouter();
  const params = useParams();
  const letter = decodeLetter(params.letter);
  const { deckId, deck, me, cards, readings, photos, isOwner, nameOf, setCard, dropCard, reloadReadings, refresh } = useDeck();
  const card = cards.find((c) => c.letter === letter);
  const canEdit = !!card && (card.author_id === me?.id || isOwner);
  const lang = deck!.lang;
  const firstCard = deck!.is_sandbox && sampleFor(lang).cards[0].letter;

  const [text, setText] = useState(card?.text ?? '');
  const [yomi, setYomi] = useState(card?.yomi ?? '');
  const [penName, setPenName] = useState(card?.pen_name ?? '');
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [now, setNow] = useState<{ start: number; end: number } | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const [photoState, setPhotoState] = useState<'idle' | 'uploading' | 'sent' | 'error'>('idle');
  const [localPhoto, setLocalPhoto] = useState<string | null>(null);
  /** The name the card prints: one given for it, or its writer's name in this deck. */
  const printedName = (c: Card) => c.pen_name ?? nameOf(c.author_id);
  const loadedFor = useRef<string | null>(null);
  const voiceBox = useRef<HTMLDivElement>(null);

  // Fill the form once the card arrives (or when moving to another letter).
  useEffect(() => {
    if (!card || loadedFor.current === card.id) return;
    loadedFor.current = card.id;
    setText(card.text);
    setYomi(card.yomi);
    setPenName(card.pen_name ?? nameOf(card.author_id));
  }, [card, nameOf]);

  // The sandbox guide sends its visitor to the voice, which is further down on a small screen.
  const loaded = !!card;
  useEffect(() => {
    if (loaded && window.location.hash === '#voice') voiceBox.current?.scrollIntoView({ block: 'center' });
  }, [loaded]);

  const book: ReadingEntry[] = useMemo(() => readings.map((r) => ({ surface: r.surface, reading: r.reading })), [readings]);
  const check = checkCard({ lang, letter, text, yomi, heard });
  const dirty = !!card && (text !== card.text || yomi !== card.yomi || penName.trim() !== printedName(card));
  const canSave = canEdit && dirty && isPublishable(check) && !saving;

  const getClip = useCallback(
    async (words: string, entries: ReadingEntry[], kana: string) => {
      try {
        return await api.voice(deckId, { text: words, yomi: kana });
      } catch (e) {
        if (!canSpeakOnDevice(lang)) throw new Error(errorText(t, e));
        return deviceClip(words, entries, lang);
      }
    },
    [api, deckId, lang, t],
  );
  const teach = useCallback(
    async (surface: string, reading: string) => {
      try {
        await api.teach(deckId, surface, reading);
      } catch (e) {
        throw new Error(e instanceof ApiError && e.code === 'bad-reading' ? t(lang === 'ja' ? 'fix.badReading.ja' : 'fix.badReading.en') : errorText(t, e));
      }
      playSfx('reveal');
      await reloadReadings();
    },
    [api, deckId, lang, reloadReadings, t],
  );
  // The sandbox guide moves on once the card with the wrong name has been heard.
  const onStep = (step: string) => {
    if (step === 'pick' && letter === firstCard) mark(deckId, 'heard');
  };
  const others = (surface: string) => cards.filter((c) => c.letter !== letter && usesSurface(c.text, surface, lang)).length;

  async function save() {
    if (!card) return;
    setSaving(true);
    setProblem(null);
    try {
      const next = await api.saveCard(card.id, { text: text.trim(), yomi: yomi.trim(), pen_name: penName.trim() === printedName(card) ? card.pen_name : penName.trim() || null });
      setCard(next);
      setText(next.text);
      setYomi(next.yomi);
      setPenName(printedName(next));
      setSavedAt(Date.now());
    } catch (e) {
      setProblem(errorText(t, e));
    } finally {
      setSaving(false);
    }
  }

  async function approve(on: boolean) {
    if (!card) return;
    try {
      await api.approveCard(card.id, on);
      if (on) playSfx('approve');
      await refresh();
    } catch (e) {
      setProblem(errorText(t, e));
    }
  }

  async function release() {
    if (!card) return;
    try {
      await api.releaseCard(card.id);
      dropCard(card.id);
      router.push(`/d/${deckId}`);
    } catch (e) {
      setProblem(errorText(t, e));
    }
  }

  async function onPhoto(file: File | undefined) {
    if (!file || !card) return;
    setPhotoState('uploading');
    try {
      const jpeg = await toUploadJpeg(file);
      setLocalPhoto(URL.createObjectURL(jpeg));
      await api.uploadPhoto(card.id, jpeg);
      setPhotoState('sent');
      await refresh();
    } catch (e) {
      setPhotoState('error');
      setProblem(errorText(t, e));
    }
  }

  if (!card) {
    return (
      <div className={styles.empty}>
        <p className={styles.bigLetter}>{letter}</p>
        <p>{t('card.open', { letter })}</p>
        <Link className="btn" href={`/d/${deckId}`}>
          {t('card.backToBoard')}
        </Link>
      </div>
    );
  }

  const pic = pictureFor(deck!, card, photos);
  const photoUrl = localPhoto ?? pic.photoUrl;
  const author = penName.trim() || printedName(card);

  return (
    <>
      <div className={styles.head}>
        <Link className={styles.back} href={`/d/${deckId}`}>
          ← {t('card.backToBoard')}
        </Link>
        <h2 className={styles.title}>
          <span className={styles.letterMark}>{letter}</span>
          {t('card.title', { letter })}
        </h2>
      </div>
      <div className={styles.layout}>
        <div className={styles.form}>
          {!canEdit && <p className="muted">{t('card.notYours', { name: author })}</p>}

          {canEdit && (
            <>
              <label className="field">
                <span>{t('card.text')}</span>
                <textarea
                  className={`textarea input-card ${styles.verse}`}
                  rows={lang === 'ja' ? 2 : 3}
                  value={text}
                  maxLength={MAX_CARD_TEXT[lang] + 10}
                  onChange={(e) => setText(e.target.value)}
                  lang={lang}
                />
                <small>{t(`card.textHint.${lang}`, { letter })}</small>
              </label>
              {lang === 'ja' && (
                <label className="field">
                  <span>{t('card.yomi')}</span>
                  <input className="input" value={yomi} onChange={(e) => setYomi(e.target.value)} lang="ja" />
                  <small>{t('card.yomiHint')}</small>
                </label>
              )}
              <RhythmMeter lang={lang} letter={letter} text={text} yomi={yomi} heard={heard} />
              {check.problems.filter((p) => p !== 'empty').length > 0 && (
                <ul className={styles.problems}>
                  {check.problems
                    .filter((p) => p !== 'empty')
                    .map((p) => (
                      <li key={p}>{t(`card.problem.${p}`, { letter, max: MAX_CARD_TEXT[lang], heard: check.startsWith ?? '' })}</li>
                    ))}
                </ul>
              )}
            </>
          )}

          {(text.trim() || card.text.trim()) && (
            <div className={styles.voiceBox} ref={voiceBox}>
              <CardVoice
                lang={lang}
                text={canEdit ? text.trim() || card.text : card.text}
                yomi={canEdit ? yomi.trim() : card.yomi}
                readings={book}
                getClip={getClip}
                onTeach={teach}
                othersUsing={others}
                onNow={setNow}
                onHeard={setHeard}
                onStep={onStep}
              />
            </div>
          )}

          {canEdit && (
            <>
              <label className="field">
                <span>{t('card.penName')}</span>
                <input className="input" value={penName} maxLength={20} onChange={(e) => setPenName(e.target.value)} />
              </label>

              <div className={styles.photoRow}>
                <label className="btn btn-small">
                  {photoUrl ? t('photo.change') : t('photo.add')}
                  <input type="file" accept="image/*" className="visually-hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
                </label>
                <span className={styles.photoNote}>
                  {photoState === 'uploading' ? t('photo.uploading') : photoState === 'sent' ? t('photo.ready') : t('photo.privacy')}
                </span>
              </div>

              <div className={styles.actions}>
                <button className="btn btn-solid btn-big" disabled={!canSave} onClick={save}>
                  {saving ? t('common.loading') : t('card.save')}
                </button>
                {!dirty && savedAt && <span className={styles.saved}>{t('card.saved')}</span>}
                {card.author_id === me?.id && !card.approved_at && (
                  <button className="btn btn-quiet btn-small" onClick={release}>
                    {t('card.release')}
                  </button>
                )}
              </div>
              {card.approved_at && !isOwner && <p className="muted">{t('card.approvedNote')}</p>}
              {!card.approved_at && card.text.trim() && !isOwner && <p className="muted">{t('card.needsApproval')}</p>}
            </>
          )}

          {isOwner && card.text.trim() && !dirty && (
            <div className={styles.ownerRow}>
              {card.approved_at ? (
                <button className="btn btn-small" onClick={() => approve(false)}>
                  {t('review.unapprove')}
                </button>
              ) : (
                <button className="btn btn-ink" onClick={() => approve(true)}>
                  {t('card.approve')}
                </button>
              )}
            </div>
          )}
          {problem && <p className={styles.problem}>{problem}</p>}
        </div>

        <div className={styles.preview}>
          <p className={styles.previewLabel}>{t('card.preview')}</p>
          <div className={styles.previewPair}>
            <ReadingCard lang={lang} letter={letter} text={text.trim() ? text : card.text} readings={book} author={author} face={deck!.card_face} now={now} emptyLabel={letter} />
            <PictureCard lang={lang} letter={letter} photoUrl={photoUrl} art={photoUrl ? null : pic.art} face={deck!.card_face} />
          </div>
        </div>
      </div>
    </>
  );
}
