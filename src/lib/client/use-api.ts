'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n/client';
import type { T } from '@/lib/i18n/t';
import { ApiError, type Api, type Me } from './api';
import { createAmplifyApi } from './amplify-api';
import { createFakeApi } from './fake-api';

let instance: Api | null = null;

/** The one backend client of this tab. Only call it in the browser. */
export function getApi(locale: string): Api {
  if (!instance) {
    instance =
      process.env.KT_FAKE_BACKEND === '1'
        ? createFakeApi()
        : createAmplifyApi(process.env.AMPLIFY_BACKEND_URL ?? '', process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '', locale);
  }
  return instance;
}

export function useApi(): Api {
  const { lang } = useLang();
  return typeof window === 'undefined' ? (null as unknown as Api) : getApi(lang);
}

export type Loaded<V> = { data: V | null; error: ApiError | null; loading: boolean; reload: () => Promise<void>; set: (v: V) => void };

/** Run a query on mount (and when deps change); `reload` runs it again without a spinner. */
export function useLoad<V>(fn: (api: Api) => Promise<V>, deps: unknown[]): Loaded<V> {
  const api = useApi();
  const [data, setData] = useState<V | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const run = useCallback(async () => {
    try {
      const v = await fnRef.current(api);
      setData(v);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError('unknown', String(e)));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, ...deps]);
  useEffect(() => {
    setLoading(true);
    void run();
  }, [run]);
  return { data, error, loading, reload: run, set: setData };
}

export function useMe(): { me: Me | null; loading: boolean; reload: () => Promise<void> } {
  const { data, loading, reload } = useLoad((api) => api.me(), []);
  return { me: data, loading, reload };
}

/** Words for an error, for a notice under a button. */
export function errorText(t: T, e: unknown, vars: Record<string, string | number> = {}): string {
  const code = e instanceof ApiError ? e.code : 'unknown';
  switch (code) {
    case 'offline':
      return t('error.offline');
    case 'signed-out':
      return t('error.signedOut');
    case 'not-member':
      return t('error.notMember');
    case 'not-found':
      return t('common.notFound');
    case 'taken':
      return t('error.taken');
    case 'limit':
      return vars.n !== undefined ? t('board.limit', vars) : t('error.limit');
    case 'closed':
      return t('board.closed');
    case 'bad-input':
      return t('error.badInput');
    case 'bad-reading':
      return t('error.badReading');
    case 'auth':
      return t('auth.error', { reason: (e as ApiError).message });
    default:
      return t('common.error');
  }
}
