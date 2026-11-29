import type { UserSessionSummary } from '../types/users.types';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
export const PARTICIPATION_WEEKS = 4;

/** Name shown for a user: display name, else the part of the email before "@". */
export const getUserDisplayName = (displayName: string | null | undefined, email: string): string =>
  displayName?.trim() || email.split('@')[0] || email;

/** Session count per module, most played first (ties sorted by name). */
export const countSessionsByModule = (
  sessions: UserSessionSummary[],
): { module: string; count: number }[] => {
  const counts = new Map<string, number>();
  for (const s of sessions) counts.set(s.formation, (counts.get(s.formation) ?? 0) + 1);
  return [...counts.entries()]
    .map(([module, count]) => ({ module, count }))
    .sort((a, b) => b.count - a.count || a.module.localeCompare(b.module));
};

/**
 * Sessions per rolling 7-day window over the last `weeks` weeks ending at `now`,
 * oldest first (the last value is the past 7 days).
 */
export const countWeeklySessions = (
  sessions: UserSessionSummary[],
  now: number,
  weeks = PARTICIPATION_WEEKS,
): number[] => {
  const buckets = new Array<number>(weeks).fill(0);
  for (const { timestamp } of sessions) {
    const age = now - timestamp;
    if (age < 0) continue;
    const weeksAgo = Math.floor(age / WEEK_MS);
    if (weeksAgo < weeks) buckets[weeks - 1 - weeksAgo] += 1;
  }
  return buckets;
};

/** Sessions grouped by user id. */
export const groupSessionsByUser = (
  sessions: UserSessionSummary[],
): Map<string, UserSessionSummary[]> => {
  const byUser = new Map<string, UserSessionSummary[]>();
  for (const s of sessions) {
    const list = byUser.get(s.userId);
    if (list) list.push(s);
    else byUser.set(s.userId, [s]);
  }
  return byUser;
};
