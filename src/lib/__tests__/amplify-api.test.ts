import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAmplifyApi } from '../client/amplify-api';

// A backend that has slept long answers one question at once, but needs three seconds for several
// that arrive at the same moment. So what a page needs first, it asks for in one go.
describe('the first questions of a page', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** A backend that answers every query on its tables with these rows. */
  function backend(rows: unknown) {
    const asked: URL[] = [];
    vi.stubGlobal('fetch', async (input: string | URL) => {
      const url = new URL(String(input), 'https://town.example');
      if (!url.pathname.startsWith('/rest/')) return Response.json(null);
      asked.push(url);
      return Response.json(rows);
    });
    return { asked, api: createAmplifyApi('https://town.backend.example', 'pk', 'en') };
  }

  const deck = { id: 'd1', title: 'Our town' };
  const cards = [{ id: 'c1', letter: 'A' }];
  const members = [{ user_id: 'u1', role: 'owner' }];
  const readings = [{ surface: 'Houston', reading: 'HOW-ston' }];

  it('asks for a deck with its cards, members and readings once', async () => {
    const { asked, api } = backend([{ ...deck, cards, members, readings }]);
    expect(await api.board('d1')).toEqual({ deck, cards, members, readings });
    expect(asked).toHaveLength(1);
    expect(asked[0].pathname).toBe('/rest/decks');
    expect(asked[0].searchParams.get('id')).toBe('eq.d1');
    expect(asked[0].searchParams.get('readings.order')).toBe('surface.asc');
  });

  it('says so when there is no such deck, or none this visitor may see', async () => {
    const { api } = backend([]);
    await expect(api.board('d1')).rejects.toMatchObject({ code: 'not-found' });
  });
});
