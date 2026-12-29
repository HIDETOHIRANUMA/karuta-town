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

export async function body<T extends object>(req: Request): Promise<T> {
  const sent: unknown = await req.json().catch(() => null);
  if (!sent || typeof sent !== 'object') throw new HttpError(400, 'bad-json');
  return sent as T;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function uuid(v: unknown, name = 'id'): string {
  if (typeof v !== 'string' || !UUID.test(v)) throw new HttpError(400, 'bad-input', `${name} must be a uuid`);
  return v;
}

/**
 * The visitor's address, for the daily limits. Never stored as it is: see addressOf in limits.ts.
 * CloudFront, which every request to an Amplify app comes through, notes it in a header of its
 * own ("198.51.100.7:46532"). x-forwarded-for would not do: it begins with whatever the visitor
 * sent. Someone on IPv6 has a whole /64 of addresses to choose from, so that counts as one.
 */
export function clientAddress(req: Request): string {
  const seen = req.headers.get('cloudfront-viewer-address');
  if (!seen) return 'local';
  const address = seen.slice(0, seen.lastIndexOf(':'));
  if (!address.includes(':')) return address;
  const [head, tail] = address.split('::').map((part) => (part ? part.split(':') : []));
  const groups = tail ? [...head, ...Array(8 - head.length - tail.length).fill('0'), ...tail] : head;
  return groups.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(':');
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
