import 'server-only';
import { createServerAdmin } from '@aws-amplifygen3/auth-js/server';
import { createClient } from '@aws-amplifygen3/backend-client-js';
import { fromNodeProviderChain } from '@aws-sdk/credential-providers';
import { env } from './env';
import { HttpError } from './http';

/** A client that acts as the signed-in user, so row level security decides what they see. */
export function userClient(req: Request) {
  const auth = req.headers.get('authorization') ?? '';
  const jwt = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!jwt) throw new HttpError(401, 'signed-out');
  const client = createClient(env.backendUrl(), env.publishableKey(), { webTokenProvider: () => jwt });
  return { client, jwt };
}

/**
 * The user id in a JWT. Only read after the backend has accepted the token for a query,
 * so the claims are the backend's own.
 */
export function subjectOf(jwt: string): string {
  try {
    const payload = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString('utf8')) as { sub?: string };
    if (payload.sub) return payload.sub;
  } catch {
    // fall through
  }
  throw new HttpError(401, 'signed-out');
}

let service: ReturnType<typeof createClient> | null = null;
/** The server's own client (service_role): bypasses RLS, so only after the route has checked. */
export function serviceClient() {
  service ??= createClient(env.backendUrl(), { awsCredentialsProvider: fromNodeProviderChain() });
  return service;
}

let admin: ReturnType<typeof createServerAdmin> | null = null;
export function adminClient() {
  admin ??= createServerAdmin({ baseUrl: `${env.backendUrl()}/auth` });
  return admin;
}

/** Turn a Data API error into an HttpError, keeping its code for the page. */
export function check<T>(res: { data: T | null; error: { code?: string; message?: string } | null }, what: string): T {
  if (res.error) {
    const code = res.error.code ?? 'error';
    const status = code === '42501' ? 403 : code === 'PGRST116' ? 404 : 400;
    throw new HttpError(status, code, `${what}: ${res.error.message ?? code}`);
  }
  if (res.data === null) throw new HttpError(404, 'not-found', what);
  return res.data;
}
