import 'server-only';
import { createHash } from 'node:crypto';
import { serviceClient } from './backend';
import { HttpError } from './http';

/** Counted by the piece, except voice-ms: the processor time spent on voicing, in milliseconds. */
export type LimitKind = 'voice' | 'voice-ms' | 'photo' | 'sandbox' | 'join';

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function thisMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export function hashSubject(s: string): string {
  return createHash('sha256').update(`kt:${s}`).digest('hex').slice(0, 32);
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
