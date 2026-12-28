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

/**
 * Run a query once per `key` (and again on `reload`). Loading is derived: it is true until a
 * result for the current key has arrived, so a new key shows the spinner without an extra render.
 */
export function useLoad<V>(fn: (api: Api) => Promise<V>, key: string): Loaded<V> {
  const api = useApi();
  const [state, setState] = useState<{ key: string | null; data: V | null; error: ApiError | null }>({ key: null, data: null, error: null });
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });
  const run = useCallback(async () => {
    try {
      const v = await fnRef.current(api);
      setState({ key, data: v, error: null });
    } catch (e) {
      setState({ key, data: null, error: e instanceof ApiError ? e : new ApiError('unknown', String(e)) });
    }
  }, [api, key]);
  useEffect(() => {
    void run();
  }, [run]);
  const fresh = state.key === key;
  return {
    data: fresh ? state.data : null,
    error: fresh ? state.error : null,
    loading: !fresh,
    reload: run,
    set: (v: V) => setState({ key, data: v, error: null }),
  };
}

/** `signedOut` only once the server has said so: while it can't be reached, nobody knows. */
export function useMe(): { me: Me | null; signedOut: boolean } {
  const { data, error, loading } = useLoad((api) => api.me(), 'me');
  return { me: data, signedOut: !loading && !data && !error };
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
    case 'auth': {
      const reason = (e as ApiError).message;
      if (reason === 'INVALID_EMAIL_OR_PASSWORD') return t('auth.wrong');
      if (reason.startsWith('USER_ALREADY_EXISTS')) return t('auth.exists');
      if (reason === 'over_request_rate_limit') return t('auth.slow');
      return t('auth.error', { reason });
    }
    default:
      return t('common.error');
  }
}
