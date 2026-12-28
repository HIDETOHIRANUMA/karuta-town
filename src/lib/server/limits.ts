import 'server-only';
import { createHmac } from 'node:crypto';
import { check, serviceClient } from './backend';
import { env } from './env';
import { clientAddress, HttpError } from './http';

/** Counted by the piece, except voice-ms: the processor time spent on voicing, in milliseconds. */
export type LimitKind = 'voice' | 'voice-ms' | 'photo' | 'sandbox' | 'join';

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function thisMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

/** What a visitor is counted under: their address behind a keyed hash, so the table never holds an address. */
export function addressOf(req: Request): string {
  return `ip:${createHmac('sha256', env.seatSecret()).update(`visitor|${clientAddress(req)}`).digest('hex').slice(0, 32)}`;
}

async function bump(subject: string, kind: LimitKind, period: string, max: number, by: number): Promise<boolean> {
  const { data, error } = await serviceClient().rpc('bump_usage', { p_subject: subject, p_kind: kind, p_period: period, p_max: max, p_by: by });
  if (error) throw new HttpError(500, 'limits', error.message);
  return data === true;
}

/** Add to a count without a limit (what something turned out to cost). */
export async function count(subject: string, kind: LimitKind, period: string, by: number): Promise<void> {
  await bump(subject, kind, period, 2_147_483_647, by);
}

/**
 * Count one use and refuse once the allowance for the period (by default the day, UTC) is
 * spent. The count is a single statement in Postgres (bump_usage), so parallel requests
 * can't both slip under it.
 */
export async function spend(subject: string, kind: LimitKind, max: number, period: string = today()): Promise<void> {
  if (!(await bump(subject, kind, period, max, 1))) throw new HttpError(429, 'limit');
}

/** A day's counts go the next day, and a month's the next month. */
export async function dropOldCounts(): Promise<number> {
  const counters = () => serviceClient().from('usage_counters').delete();
  const days = check(await counters().like('period', '____-__-__').lt('period', today()).select('kind'), 'day counts') as unknown[];
  const months = check(await counters().lt('period', thisMonth()).select('kind'), 'month counts') as unknown[];
  return days.length + months.length;
}
