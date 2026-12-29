import { PlanArt } from '@/components/art/plan-scenes';
import { PictureCard } from '@/components/card/Cards';
import { AppLink } from '@/components/site/AppLink';
import siteStyles from '@/components/site/site.module.css';
import { SiteHeader } from '@/components/site/SiteHeader';
import { WakeEarly } from '@/components/site/WakeEarly';
import { LANDING, SOURCES } from '@/content/landing';
import { lessonClip } from '@/content/lesson-clips';
import { LESSONS } from '@/content/lessons';
import { lessonsPage, type UiLang } from '@/lib/i18n/lang';
import { makeT } from '@/lib/i18n/t';
import { LessonCard } from './LessonCard';
import styles from './lessons.module.css';
import { PrintButton } from './PrintButton';

/** A web address stays on one line. */
const withAddresses = (text: string) => text.split(/([a-z-]+(?:\.[a-z]+)+)/).map((part, i) => (i % 2 ? <span key={i} className={styles.address}>{part}</span> : part));

/** The plan for teachers: a static page, and an A4 handout when it is printed. */
export function Lessons({ lang }: { lang: UiLang }) {
  const t = makeT(lang);
  const c = LESSONS[lang];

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

      <main className={styles.page}>
        <section className={styles.top}>
          <p className={styles.kicker}>{c.kicker}</p>
          <h1>{c.title}</h1>
          <p className={styles.lede}>{c.lede}</p>
          <p className={styles.onPaper}>karuta-town.amplify.app{lessonsPage(lang)}</p>
          <div className={styles.actions}>
            <AppLink className="btn btn-solid btn-big" href="/try">
              {LANDING[lang].ctaSandbox}
            </AppLink>
            <PrintButton>{c.print}</PrintButton>
          </div>
          <ol className={styles.row}>
            {c.steps.map((step, i) => (
              <li key={step.scene}>
                <a href={`#step-${i + 1}`} aria-label={`${step.letter} ${step.when}: ${step.title}`}>
                  <PictureCard lang={lang} letter={step.letter} art={<PlanArt id={step.scene} />} />
                </a>
              </li>
            ))}
          </ol>
        </section>

        <ol className={styles.steps}>
          {c.steps.map((step, i) => (
            <li key={step.scene} id={`step-${i + 1}`} className={styles.step}>
              <LessonCard lang={lang} step={step} clip={lessonClip(lang, step.scene)} play={t('voice.play')} stop={t('voice.stop')} />
              <div className={styles.text}>
                <p className={styles.when}>{step.when}</p>
                <h2>{step.title}</h2>
                <p>{step.body}</p>
                <p className={styles.inApp}>
                  <b>{c.inApp}</b>
                  {step.note ?? step.inApp.map((key) => <span key={key}>{t(key)}</span>)}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <section className={styles.argued}>
          <h2>{c.arguedTitle}</h2>
          <p>{c.argued}</p>
        </section>

        <section className={styles.before}>
          <h2>{c.beforeTitle}</h2>
          <div>
            {c.before.map((x) => (
              <div key={x.title}>
                <h3>{x.title}</h3>
                <p>{withAddresses(x.body)}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.hard}>
          <h2>{c.hardTitle}</h2>
          <p className={styles.lede}>{c.hardLede}</p>
          <table>
            <thead>
              <tr>
                <th scope="col">{c.hardThere}</th>
                <th scope="col">{c.hardHere}</th>
              </tr>
            </thead>
            <tbody>
              {c.hard.map((x) => (
                <tr key={x.there}>
                  <td>{x.there}</td>
                  <td>{x.here}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={styles.honest}>{c.honest}</p>
          <p className={styles.source}>
            <a href={SOURCES.hamaoka.url} target="_blank" rel="noreferrer">
              {c.source}
            </a>
          </p>
        </section>

        <section className={styles.closing}>
          <h2>{c.closing}</h2>
          <AppLink className="btn btn-solid btn-big" href="/try">
            {LANDING[lang].ctaSandbox}
          </AppLink>
        </section>
      </main>

      <footer className={siteStyles.footer}>
        <p>{LANDING[lang].footerNote}</p>
      </footer>
    </>
  );
}
