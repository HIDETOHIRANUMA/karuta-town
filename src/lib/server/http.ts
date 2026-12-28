import 'server-only';

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message?: string,
  ) {
    super(message ?? code);
  }
}

export function json(data: unknown, init?: ResponseInit): Response {
  return Response.json(data, { ...init, headers: { 'cache-control': 'no-store', ...(init?.headers ?? {}) } });
}

/** Run a handler and turn thrown HttpErrors into JSON answers the page can show. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.code, message: e.message }, { status: e.status });
    console.error(e);
    return json({ error: 'server' }, { status: 500 });
  }
}

export async function body<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, 'bad-json');
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function uuid(v: unknown, name = 'id'): string {
  if (typeof v !== 'string' || !UUID.test(v)) throw new HttpError(400, 'bad-input', `${name} must be a uuid`);
  return v;
}

/** The visitor's address, for the daily limits. Never stored as it is: see addressOf in limits.ts. */
export function clientAddress(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd?.split(',')[0] ?? req.headers.get('x-real-ip') ?? 'unknown').trim();
}

/** A media file, whole or the part a player asks for (Safari plays nothing without ranges). */
export function media(req: Request, bytes: Uint8Array, headers: Record<string, string>): Response {
  const all = { ...headers, 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff' };
  const asked = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') ?? '');
  if (!asked || (!asked[1] && !asked[2])) return new Response(bytes.slice(), { headers: { ...all, 'content-length': String(bytes.length) } });
  const from = asked[1] ? Number(asked[1]) : Math.max(0, bytes.length - Number(asked[2]));
  const to = asked[1] && asked[2] ? Math.min(Number(asked[2]), bytes.length - 1) : bytes.length - 1;
  if (from > to) return new Response(null, { status: 416, headers: { ...all, 'content-range': `bytes */${bytes.length}` } });
  return new Response(bytes.slice(from, to + 1), { status: 206, headers: { ...all, 'content-length': String(to - from + 1), 'content-range': `bytes ${from}-${to}/${bytes.length}` } });
}
