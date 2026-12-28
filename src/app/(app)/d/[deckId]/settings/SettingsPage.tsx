'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useDeck } from '@/components/app/DeckProvider';
import { errorText, useApi } from '@/lib/client/use-api';
import { useT } from '@/lib/i18n/client';
import { VOICES, type CardFace, type Deck, type Pace, type Voice } from '@/lib/types';
import styles from '@/components/app/pages.module.css';
import own from './settings.module.css';

type Form = Pick<Deck, 'title' | 'place' | 'voice' | 'pace' | 'card_face' | 'cards_per_writer' | 'is_open' | 'is_public'>;

export function SettingsPage() {
  const t = useT();
  const api = useApi();
  const router = useRouter();
  const { deckId, deck, isOwner, reloadDeck } = useDeck();
  const [form, setForm] = useState<Form>(() => ({
    title: deck!.title,
    place: deck!.place,
    voice: deck!.voice,
    pace: deck!.pace,
    card_face: deck!.card_face,
    cards_per_writer: deck!.cards_per_writer,
    is_open: deck!.is_open,
    is_public: deck!.is_public,
  }));
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [invite, setInvite] = useState<{ on: boolean; code: string | null }>({ on: false, code: null });
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState('');

  useEffect(() => {
    if (isOwner) api.hasInvite(deckId).then((on) => setInvite((v) => ({ ...v, on })), () => {});
  }, [api, deckId, isOwner]);

  if (!isOwner) return <p className="muted">{t('error.notMember')}</p>;
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: v }));
  };
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  const listenUrl = deck!.share_slug ? `${origin}/listen/${deck!.share_slug}` : null;
  const inviteUrl = invite.code ? `${origin}/i#${invite.code}` : null;

  async function save() {
    setProblem(null);
    try {
      await api.updateDeck(deckId, { ...form, title: form.title.trim(), place: form.place.trim() });
      await reloadDeck();
      setSaved(true);
    } catch (e) {
      setProblem(errorText(t, e));
    }
  }

  async function makeInvite() {
    try {
      const code = await api.invite(deckId);
      setInvite({ on: true, code });
    } catch (e) {
      setProblem(errorText(t, e));
    }
  }

  async function dropInvite() {
    await api.dropInvite(deckId);
    setInvite({ on: false, code: null });
  }

  async function remove() {
    try {
      await api.deleteDeck(deckId);
      router.push('/decks');
    } catch (e) {
      setProblem(errorText(t, e));
    }
  }

  return (
    <div className={own.wrap}>
      <h2 className={styles.h2}>{t('settings.title')}</h2>

      <section className={`panel ${own.block}`}>
        <label className="field">
          <span>{t('deck.title')}</span>
          <input className="input input-card" value={form.title} maxLength={60} onChange={(e) => set('title', e.target.value)} />
        </label>
        <label className="field">
          <span>{t('deck.place')}</span>
          <input className="input" value={form.place} maxLength={60} onChange={(e) => set('place', e.target.value)} />
        </label>
        <div className={own.two}>
          <label className="field">
            <span>{t('settings.voice')}</span>
            <select className="select" value={form.voice} onChange={(e) => set('voice', e.target.value as Voice)}>
              {VOICES[deck!.lang].map((v) => (
                <option key={v} value={v}>
                  {t(`voice.name.${v}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('settings.pace')}</span>
            <select className="select" value={form.pace} onChange={(e) => set('pace', e.target.value as Pace)}>
              <option value="slow">{t('settings.pace.slow')}</option>
              <option value="normal">{t('settings.pace.normal')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t('settings.face')}</span>
            <select className="select" value={form.card_face} onChange={(e) => set('card_face', e.target.value as CardFace)}>
              <option value="mincho">{t('settings.face.mincho')}</option>
              <option value="kyokasho">{t('settings.face.kyokasho')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t('settings.perWriter')}</span>
            <input
              className="input"
              type="number"
              min={1}
              max={deck!.lang === 'ja' ? 44 : 26}
              value={form.cards_per_writer}
              onChange={(e) => set('cards_per_writer', Math.max(1, Math.min(44, Number(e.target.value) || 1)))}
            />
          </label>
        </div>
        <label className={own.toggle}>
          <input type="checkbox" checked={form.is_open} onChange={(e) => set('is_open', e.target.checked)} />
          <span>{t('settings.open')}</span>
        </label>
        <label className={own.toggle}>
          <input type="checkbox" checked={form.is_public} onChange={(e) => set('is_public', e.target.checked)} />
          <span>{t('settings.public')}</span>
        </label>
        {listenUrl && form.is_public && (
          <p className={own.link}>
            {t('settings.publicLink')}: <a href={listenUrl}>{listenUrl}</a>
          </p>
        )}
        <div className={own.row}>
          <button className="btn btn-solid" onClick={save}>
            {t('settings.save')}
          </button>
          {saved && <span className={styles.ok}>{t('card.saved')}</span>}
        </div>
        {problem && <p role="alert" className={styles.problem}>{problem}</p>}
      </section>

      <section className={`panel ${own.block}`}>
        <h3 className={styles.h3}>{t('invite.title')}</h3>
        <p className="muted">{t('invite.lede')}</p>
        {inviteUrl ? (
          <div className={own.inviteBox}>
            <code>{inviteUrl}</code>
            <button
              className="btn btn-small btn-ink"
              onClick={async () => {
                await navigator.clipboard.writeText(inviteUrl);
                setCopied(true);
              }}
            >
              {copied ? t('invite.copied') : t('invite.copy')}
            </button>
          </div>
        ) : (
          invite.on && <p className="muted">{t('invite.active')}</p>
        )}
        <div className={own.row}>
          <button className="btn btn-small" onClick={makeInvite}>
            {invite.on ? t('invite.remake') : t('invite.make')}
          </button>
          {invite.on && (
            <button className="btn btn-small btn-quiet" onClick={dropInvite}>
              {t('invite.drop')}
            </button>
          )}
        </div>
      </section>

      <section className={`panel ${own.block} ${own.danger}`}>
        <h3 className={styles.h3}>{t('settings.delete')}</h3>
        <p className="muted">{t('deck.deleteConfirm')}</p>
        <div className={own.row}>
          <input className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={deck!.title} />
          <button className="btn" disabled={confirm.trim() !== deck!.title} onClick={remove}>
            {t('settings.delete')}
          </button>
        </div>
      </section>
    </div>
  );
}
