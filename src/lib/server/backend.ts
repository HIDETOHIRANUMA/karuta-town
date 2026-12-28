import 'server-only';
import { createServerAdmin } from '@aws-amplifygen3/auth-js/server';
import { createClient } from '@aws-amplifygen3/backend-client-js';
import { fromNodeProviderChain } from '@aws-sdk/credential-providers';
import { doorbell } from '../doorbell';
import { env } from './env';
import { HttpError } from './http';

/** Every client below writes through this, so the first write of a new or long idle server waits until the database is up. */
const database = doorbell(async () => {
  const { error } = await createClient(env.backendUrl(), { awsCredentialsProvider: fromNodeProviderChain() }).from('decks').select('id', { head: true }).limit(1);
  if (error) throw error;
});

/** A client that acts as the signed-in user, so row level security decides what they see. */
export function userClient(req: Request) {
  const auth = req.headers.get('authorization') ?? '';
  const jwt = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!jwt) throw new HttpError(401, 'signed-out');
  const client = createClient(env.backendUrl(), env.publishableKey(), { webTokenProvider: () => jwt, global: { fetch: database.fetch } });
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
  service ??= createClient(env.backendUrl(), { awsCredentialsProvider: fromNodeProviderChain(), global: { fetch: database.fetch } });
  return service;
}

let admin: ReturnType<typeof createServerAdmin> | null = null;
export function adminClient() {
  admin ??= createServerAdmin({ baseUrl: `${env.backendUrl()}/auth`, fetch: database.fetch });
  return admin;
}

type Answer<T> = { data: T | null; error: { code?: string; message?: string } | null; status?: number };

/**
 * What a query found, or null where there is no such row. A query that failed is thrown as an
 * HttpError with its code, so trouble on the way never passes for "no such row".
 */
export function found<T>({ data, error, status = 400 }: Answer<T>, what: string): T | null {
  if (!error) return data;
  const code = error.code || 'error';
  throw new HttpError(code === '42501' ? 403 : code === 'PGRST116' ? 404 : status === 0 || status >= 500 ? 503 : 400, code, `${what}: ${error.message ?? code}`);
}

/** The same, where there has to be a row. */
export function check<T>(answer: Answer<T>, what: string): T {
  const data = found(answer, what);
  if (data === null) throw new HttpError(404, 'not-found', what);
  return data;
}
