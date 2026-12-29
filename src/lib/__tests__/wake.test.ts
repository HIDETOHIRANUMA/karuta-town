import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// After a quiet spell the server and the database are both asleep, so the page rings both at once.
describe('the browser’s ring', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    vi.stubEnv('AMPLIFY_BACKEND_URL', 'https://town.backend.example');
    vi.stubEnv('AMPLIFY_BACKEND_PUBLISHABLE_KEY', 'pk');
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  /** Answers after so many milliseconds, or not at all. */
  function answers(times: Record<string, number | null>) {
    const sent: { url: string; at: number }[] = [];
    const start = Date.now();
    vi.stubGlobal('fetch', async (url: string) => {
      sent.push({ url, at: Date.now() - start });
      const ms = times[url];
      await new Promise((go) => setTimeout(go, ms ?? 500));
      if (ms === null) throw new TypeError('Failed to fetch');
      return new Response('null', { status: 200 });
    });
    return { sent, now: () => Date.now() - start };
  }

  it('goes to the server and to the database at the same moment', async () => {
    const { sent, now } = answers({ '/api/health': 4400, 'https://town.backend.example/auth/get-session': 4200 });
    const { database } = await import('../client/wake');
    const up = database.awake();
    await vi.runAllTimersAsync();
    await up;
    expect(sent).toEqual([
      { url: 'https://town.backend.example/auth/get-session', at: 0 },
      { url: '/api/health', at: 0 },
    ]);
    expect(now()).toBe(4400);
  });

  it('needs only the server’s answer', async () => {
    const { sent, now } = answers({ '/api/health': 900, 'https://town.backend.example/auth/get-session': null });
    const { database } = await import('../client/wake');
    const up = database.awake();
    await vi.advanceTimersByTimeAsync(900);
    await up;
    expect(now()).toBe(900);
    await database.awake();
    expect(sent).toHaveLength(2);
  });
});
