import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { doorbell } from '../doorbell';

/** A database that needs three seconds to wake, and what reached it in which order. */
function sleeper() {
  const seen: string[] = [];
  let up = false;
  const ring = vi.fn(async () => {
    seen.push('ring');
    await new Promise((go) => setTimeout(go, 3000));
    up = true;
    seen.push('up');
  });
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    seen.push(`${init?.method ?? 'GET'} ${up ? 'taken' : 'turned away'}`);
    return new Response(null, { status: up ? 204 : 502 });
  });
  return { seen, ring, sleep: () => (up = false) };
}

describe('doorbell', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const settle = async <T,>(work: Promise<T>) => {
    await vi.runAllTimersAsync();
    return work;
  };

  it('lets a read go ahead of the first write', async () => {
    const { seen, ring } = sleeper();
    const db = doorbell(ring);
    expect((await settle(db.fetch('/rest/cards', { method: 'POST' }))).status).toBe(204);
    expect(seen).toEqual(['ring', 'up', 'POST taken']);
  });
  it('rings once for everyone who is waiting', async () => {
    const { ring } = sleeper();
    const db = doorbell(ring);
    await settle(Promise.all([db.awake(), db.fetch('/a', { method: 'POST' }), db.fetch('/b', { method: 'PATCH' }), db.fetch('/c', { method: 'DELETE' })]));
    expect(ring).toHaveBeenCalledTimes(1);
  });
  it('does not ring again while the database is in use, and does after a quiet spell', async () => {
    const { ring, sleep } = sleeper();
    const db = doorbell(ring);
    await settle(db.awake());
    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(3 * 60_000);
      await db.fetch('/rest/cards');
      await db.fetch('/rest/cards', { method: 'POST' });
    }
    expect(ring).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(6 * 60_000);
    sleep();
    expect((await settle(db.fetch('/rest/cards', { method: 'POST' }))).status).toBe(204);
    expect(ring).toHaveBeenCalledTimes(2);
  });
  it('remembers the answer on the next page, for as long as the database surely stays up', async () => {
    const { seen, ring, sleep } = sleeper();
    let kept = -Infinity;
    const note = { read: () => kept, write: (at: number) => void (kept = at) };
    await settle(doorbell(ring, note).awake());
    vi.advanceTimersByTime(60_000);
    await doorbell(ring, note).fetch('/rest/cards', { method: 'POST' });
    expect(seen).toEqual(['ring', 'up', 'POST taken']);
    vi.advanceTimersByTime(6 * 60_000);
    sleep();
    expect((await settle(doorbell(ring, note).fetch('/rest/cards', { method: 'POST' }))).status).toBe(204);
    expect(ring).toHaveBeenCalledTimes(2);
  });
  it('sends the write all the same when nobody answers the bell, and rings again next time', async () => {
    const ring = vi.fn(async () => Promise.reject(new Error('no answer')));
    vi.stubGlobal('fetch', async () => new Response(null, { status: 502 }));
    const db = doorbell(ring);
    expect((await settle(db.fetch('/rest/cards', { method: 'POST' }))).status).toBe(502);
    expect((await settle(db.fetch('/rest/cards', { method: 'POST' }))).status).toBe(502);
    expect(ring).toHaveBeenCalledTimes(2);
  });
});
