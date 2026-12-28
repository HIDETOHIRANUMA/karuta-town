import 'server-only';
import { createHash } from 'node:crypto';
import { serviceClient } from './backend';
import { HttpError } from './http';

export type LimitKind = 'voice' | 'photo' | 'sandbox' | 'join';

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function thisMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export function hashSubject(s: string): string {
  return createHash('sha256').update(`kt:${s}`).digest('hex').slice(0, 32);
}

/**
 * Count one use and refuse once the allowance for the period (by default the day, UTC) is
 * spent. The count is a single statement in Postgres (bump_usage), so parallel requests
 * can't both slip under it.
 */
export async function spend(subject: string, kind: LimitKind, max: number, period: string = today()): Promise<void> {
  const { data, error } = await serviceClient().rpc('bump_usage', { p_subject: subject, p_kind: kind, p_period: period, p_max: max });
  if (error) throw new HttpError(500, 'limits', error.message);
  if (data !== true) throw new HttpError(429, 'limit');
}
