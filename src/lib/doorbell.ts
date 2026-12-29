/**
 * For a database that sleeps. The free one does after five quiet minutes, and takes a few seconds
 * to wake. A read that reaches it meanwhile is held until it is up. A write is held too, or turned
 * away with an empty 502 (five of 60 were, when measured). A page can't tell that from a lost
 * connection, and nobody can say how far such a write got, so it should not simply be sent again.
 *
 * So whoever wants to write rings first: a small read goes ahead, and the write follows once
 * that has been answered. While the database is in use there is nothing to wait for.
 */
const SURELY_AWAKE_MS = 4 * 60_000;

/** Where the time of the last answer can be kept, for a memory that outlives the page. */
export interface Note {
  read(): number;
  write(at: number): void;
}

/** `ring` asks the database something small, and rejects if there was no answer. */
export function doorbell(ring: () => PromiseLike<unknown>, note?: Note) {
  let answeredAt = -Infinity;
  let ringing: Promise<void> | null = null;
  const answered = () => {
    answeredAt = Date.now();
    note?.write(answeredAt);
  };

  /** Resolves once the database is up. If it can't be reached, too: the next request will say so. */
  async function awake(): Promise<void> {
    if (Date.now() - Math.max(answeredAt, note?.read() ?? -Infinity) < SURELY_AWAKE_MS) return;
    ringing ??= Promise.resolve(ring())
      .then(answered, () => {})
      .finally(() => {
        ringing = null;
      });
    await ringing;
  }

  /** A fetch to that database, whose writes wait until it is up. */
  const fetchAwake: typeof fetch = async (input, init) => {
    if (!/^(get|head)$/i.test(init?.method ?? 'GET')) await awake();
    const res = await fetch(input, init);
    if (res.status < 500) answered();
    return res;
  };

  return { awake, fetch: fetchAwake };
}
