import Link from 'next/link';
import { Logo } from './Logo';
import styles from './site.module.css';

/** For an address that leads nowhere. In both languages, because the 404 is one static page. */
export function Lost() {
  return (
    <>
      <header className={styles.header}>
        <Logo />
      </header>
      <main className={styles.lost}>
        <h1 lang="en">That card isn’t in the deck.</h1>
        <p lang="ja">その札は、このかるたにありません。</p>
        <Link className="btn btn-solid" href="/">
          Karuta Town
        </Link>
      </main>
    </>
  );
}
