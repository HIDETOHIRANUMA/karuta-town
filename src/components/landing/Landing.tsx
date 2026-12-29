import Link from 'next/link';
import { PlanArt } from '@/components/art/plan-scenes';
import { Art } from '@/components/art/scenes';
import { ClaimBoard, type BoardEntry } from '@/components/board/ClaimBoard';
import { PictureCard, ReadingCard } from '@/components/card/Cards';
import { AppLink } from '@/components/site/AppLink';
import siteStyles from '@/components/site/site.module.css';
import { SiteHeader } from '@/components/site/SiteHeader';
import { WakeEarly } from '@/components/site/WakeEarly';
import { RhythmMeter } from '@/components/voice/RhythmMeter';
import { LANDING, PROJECT, SOURCES } from '@/content/landing';
import { LESSONS } from '@/content/lessons';
import { KAZAMINE } from '@/content/sample-decks';
import { lessonsPage, type UiLang } from '@/lib/i18n/lang';
import { makeT } from '@/lib/i18n/t';
import { LETTER_SETS } from '@/lib/kana';
import { GuidedDemo } from './GuidedDemo';
import styles from './landing.module.css';

const BOARD_SAMPLE: Record<string, BoardEntry> = Object.fromEntries(
  [
    ['み', 'めい', 'approved'],
    ['か', 'りく', 'approved'],
    ['さ', 'あおい', 'written'],
    ['ま', 'ゆうと', 'approved'],
    ['え', 'こはる', 'written'],
    ['あ', 'そうた', 'approved'],
    ['ゆ', 'ひなた', 'written'],
    ['た', 'れん', 'approved'],
    ['ふ', 'つむぎ', 'claimed'],
    ['は', 'はると', 'written'],
    ['き', 'ゆい', 'claimed'],
    ['の', 'いつき', 'written'],
    ['ら', 'みお', 'claimed'],
    ['こ', 'さくら', 'approved'],
    ['な', 'えま', 'written'],
  ].map(([k, name, state]) => [k, { name, state: state as BoardEntry['state'] }]),
);

function Hand() {
  return (
    <svg viewBox="0 0 100 150" className={styles.hand} aria-hidden>
      <g filter="url(#kt-cut-soft)" fill="#fffefa">
        <rect x="33" y="-10" width="34" height="62" rx="8" />
        <rect x="20" y="40" width="60" height="52" rx="18" />
        <rect x="21" y="76" width="13" height="50" rx="6.5" />
        <rect x="35.5" y="80" width="13" height="58" rx="6.5" />
        <rect x="50" y="80" width="13" height="56" rx="6.5" />
        <rect x="64.5" y="76" width="13" height="46" rx="6.5" />
        <rect x="2" y="56" width="13" height="40" rx="6.5" transform="rotate(-32 8 76)" />
      </g>
    </svg>
  );
}

export function Landing({ lang }: { lang: UiLang }) {
  const t = makeT(lang);
  const c = LANDING[lang];
  const mi = KAZAMINE.cards[0];
  const links = (['code', 'film', 'story'] as const).filter((k) => PROJECT[k]);

  return (
    <>
      <WakeEarly />
      <SiteHeader>
        <AppLink className="btn btn-quiet btn-small" href="/login">
          {t('nav.signIn')}
        </AppLink>
        <AppLink className={`btn btn-small ${siteStyles.hideSmall}`} href="/decks/new">
          {t('nav.startDeck')}
        </AppLink>
      </SiteHeader>

      <main>
        <section className={styles.hero}>
          <div>
            <p className={styles.kicker}>{c.eyebrow}</p>
            <h1 className={styles.h1}>{c.h1}</h1>
            <p className={styles.heroLede}>{c.lede}</p>
            <div className={styles.ctas}>
              <a className="btn btn-solid btn-big" href="#demo">
                {c.ctaDemo}
              </a>
              <AppLink className="btn btn-big" href="/try">
                {c.ctaSandbox}
              </AppLink>
            </div>
          </div>
          <div className={styles.fan} aria-hidden>
            <div>
              <PictureCard lang="ja" letter="か" art={<Art id="pinwheels" />} />
            </div>
            <div>
              <PictureCard lang="ja" letter="み" art={<Art id="bridge-school" />} />
            </div>
            <div>
              <PictureCard lang="en" letter="H" art={<Art id="dawn-street" />} />
            </div>
            <div>
              <ReadingCard lang="ja" letter="み" text={mi.text} readings={[...KAZAMINE.readings, KAZAMINE.lesson]} author={mi.penName} />
            </div>
          </div>
        </section>

        <section className={styles.section} id="demo">
          <p className={styles.kicker}>{lang === 'ja' ? 'デモ' : 'Demo'}</p>
          <h2 className={styles.h2}>{c.demoTitle}</h2>
          <GuidedDemo
            copy={{
              steps: c.demoSteps,
              tabs: c.demoTabs,
              reset: c.demoReset,
              ledes: {
                ja: lang === 'ja' ? c.demoLede : LANDING.en.demoLede,
                en:
                  lang === 'ja'
                    ? '英語の札の例です。町の大通りは Houston Street。テキサスの都市とちがい、この町では「ハウストン」と読みます。'
                    : 'Maple Hollow’s main street is Houston Street. Unlike the city in Texas, the town says “HOW-stun”.',
              },
            }}
          />
        </section>

        <section className={styles.section}>
          <p className={styles.kicker}>{lang === 'ja' ? 'かるたとは' : 'What is karuta'}</p>
          <h2 className={styles.h2}>{c.karutaTitle}</h2>
          <div className={styles.rules}>
            <div className={styles.rule}>
              <div className={styles.ruleArt}>
                <div className={styles.readerCard}>
                  <ReadingCard lang="ja" letter="み" text={mi.text} readings={[...KAZAMINE.readings, KAZAMINE.lesson]} />
                </div>
              </div>
              <h3>{c.karutaSteps[0].title}</h3>
              <p>{c.karutaSteps[0].body}</p>
            </div>
            <div className={styles.rule}>
              <div className={styles.ruleArt}>
                <div className={styles.floor}>
                  {KAZAMINE.cards.slice(0, 6).map((card) => (
                    <PictureCard key={card.letter} lang="ja" letter={card.letter} art={<Art id={card.scene} />} />
                  ))}
                </div>
              </div>
              <h3>{c.karutaSteps[1].title}</h3>
              <p>{c.karutaSteps[1].body}</p>
            </div>
            <div className={styles.rule}>
              <div className={styles.ruleArt}>
                <div className={styles.slap}>
                  {[KAZAMINE.cards[1], KAZAMINE.cards[0], KAZAMINE.cards[2]].map((card) => (
                    <PictureCard key={card.letter} lang="ja" letter={card.letter} art={<Art id={card.scene} />} />
                  ))}
                  <Hand />
                </div>
              </div>
              <h3>{c.karutaSteps[2].title}</h3>
              <p>{c.karutaSteps[2].body}</p>
            </div>
          </div>

          <div className={styles.history}>
            <figure className={styles.print}>
              {/* A public-domain print from the Art Institute of Chicago (CC0), kept as it was downloaded. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/art/harunobu-young-women-playing-poem-cards.jpg" width={843} height={663} alt={c.printAlt} loading="lazy" />
              <figcaption>
                <span>{c.printNote}</span>
                <a href={SOURCES.harunobu.url} target="_blank" rel="noreferrer">
                  {SOURCES.harunobu.title[lang]}
                </a>
              </figcaption>
            </figure>
            <div>
              <h3>{c.historyTitle}</h3>
              <p>{c.history}</p>
              <p>{c.historyAfter}</p>
              <p className={styles.source}>
                <a href={SOURCES.jomo.url} target="_blank" rel="noreferrer">
                  {SOURCES.jomo.title[lang]}
                </a>
              </p>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <p className={styles.kicker}>{lang === 'ja' ? 'つかいかた' : 'How it works'}</p>
          <h2 className={styles.h2}>{c.howTitle}</h2>
          <div className={styles.how}>
            <div>
              <div className={styles.howArt}>
                <div className={styles.miniBoard}>
                  <ClaimBoard letters={LETTER_SETS.kana44} entries={BOARD_SAMPLE} legend={false} missingStrip={false} compact />
                </div>
              </div>
              <h3>
                <span className={styles.num}>1</span>
                {c.how[0].title}
              </h3>
              <p>{c.how[0].body}</p>
            </div>
            <div>
              <div className={styles.howArt}>
                <div className={styles.miniEditor}>
                  <ReadingCard lang="ja" letter="か" text={KAZAMINE.cards[1].text} readings={KAZAMINE.readings} />
                  <div className={styles.miniSide}>
                    <div className={styles.miniLine} lang="ja" aria-hidden>
                      <i />
                      <span>
                        <em>風峰</em>の <b>丘</b>で…
                      </span>
                    </div>
                    <RhythmMeter lang="ja" letter="か" text={KAZAMINE.cards[1].text} yomi={KAZAMINE.cards[1].yomi} />
                  </div>
                </div>
              </div>
              <h3>
                <span className={styles.num}>2</span>
                {c.how[1].title}
              </h3>
              <p>{c.how[1].body}</p>
            </div>
            <div>
              <div className={styles.howArt}>
                <div className={styles.sheet}>
                  {KAZAMINE.cards.map((card) => (
                    <PictureCard key={card.letter} lang="ja" letter={card.letter} art={<Art id={card.scene} />} flat />
                  ))}
                </div>
              </div>
              <h3>
                <span className={styles.num}>3</span>
                {c.how[2].title}
              </h3>
              <p>{c.how[2].body}</p>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <p className={styles.kicker}>{lang === 'ja' ? '学校で' : 'In school'}</p>
          <h2 className={styles.h2}>{c.classTitle}</h2>
          <p className={styles.lede}>{c.classLede}</p>
          <div className={styles.classGrid}>
            <figure className={styles.quote} style={{ margin: 0 }}>
              <span className="muted" style={{ fontSize: '0.875rem' }}>
                {c.classQuoteLead}
              </span>
              <blockquote lang="ja">{LANDING.ja.classQuote}</blockquote>
              {lang === 'en' ? <p style={{ marginTop: 6, color: 'var(--ink-2)' }}>{c.classQuote}</p> : null}
              <figcaption>
                <a href={SOURCES.hamaoka.url} target="_blank" rel="noreferrer">
                  {SOURCES.hamaoka.title[lang]}
                </a>
              </figcaption>
            </figure>
            <div className={styles.items}>
              {c.classItems.map((item) => (
                <div key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              ))}
            </div>
          </div>
          <Link className={styles.plan} href={lessonsPage(lang)}>
            <span className={styles.planCards} aria-hidden>
              {LESSONS[lang].steps.map((step) => (
                <PictureCard key={step.scene} lang={lang} letter={step.letter} art={<PlanArt id={step.scene} />} />
              ))}
            </span>
            <span className={styles.planText}>
              <b>{LESSONS[lang].title}</b>
              <span>{c.classPlan}</span>
            </span>
          </Link>
        </section>

        <section className={styles.section}>
          <p className={styles.kicker}>AWS</p>
          <h2 className={styles.h2}>{c.techTitle}</h2>
          <p className={styles.lede}>{c.techLede}</p>
          <div className={styles.tech}>
            {c.tech.map((x) => (
              <div key={x.name}>
                <h3>{x.name}</h3>
                <p>{x.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.closing}>
            <h2>{lang === 'ja' ? 'あなたの町の44文字を、町のみんなで。' : 'Your town has 26 letters to fill. Start with one.'}</h2>
            <div className={styles.ctas} style={{ marginTop: 0 }}>
              <AppLink className="btn btn-solid btn-big" href="/decks/new">
                {c.ctaStart}
              </AppLink>
              <AppLink className="btn btn-big" href="/try">
                {c.ctaSandbox}
              </AppLink>
            </div>
          </div>
        </section>
      </main>

      <footer className={siteStyles.footer}>
        <p>{c.footerNote}</p>
        {links.length > 0 && (
          <p className={siteStyles.links}>
            {links.map((k) => (
              <a key={k} href={PROJECT[k]} target="_blank" rel="noreferrer">
                {c[k]}
              </a>
            ))}
          </p>
        )}
        <div>
          <p style={{ fontWeight: 700, color: 'var(--ink-2)' }}>{c.sourcesTitle}</p>
          <ol>
            <li>
              <a href={SOURCES.jomo.url} target="_blank" rel="noreferrer">
                {SOURCES.jomo.title[lang]}
              </a>
            </li>
            <li>
              <a href={SOURCES.hamaoka.url} target="_blank" rel="noreferrer">
                {SOURCES.hamaoka.title[lang]}
              </a>
            </li>
          </ol>
        </div>
      </footer>
    </>
  );
}
