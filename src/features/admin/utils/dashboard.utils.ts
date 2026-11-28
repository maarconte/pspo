import { INFO_MESSAGE_LIFETIME_DAYS, type AppEnv } from '../../../utils/constants';
import type { DailyQuizCount, InfoMessage } from '../types/dashboard.types';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Local-time `YYYY-MM-DD` key, so a quiz is counted on the admin's calendar day. */
export const toDayKey = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/** Midnight (local time) of the first day of a `days`-long window ending today. */
export const getWindowStart = (days: number, now: Date = new Date()): Date => {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - (days - 1));
  return start;
};

/**
 * Buckets quiz completion timestamps (ms) by day over the last `days` days,
 * oldest first. Days without quizzes are kept with a count of 0 so the chart
 * has no gaps; timestamps outside the window are ignored.
 */
export const buildDailyQuizSeries = (
  timestamps: number[],
  days: number,
  now: Date = new Date(),
): DailyQuizCount[] => {
  const start = getWindowStart(days, now);
  const counts = new Map<string, number>();
  const series: DailyQuizCount[] = [];

  for (let i = 0; i < days; i++) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const key = toDayKey(day);
    counts.set(key, 0);
    series.push({ date: key, count: 0 });
  }

  for (const ts of timestamps) {
    const key = toDayKey(new Date(ts));
    const current = counts.get(key);
    if (current !== undefined) counts.set(key, current + 1);
  }

  return series.map((entry) => ({ ...entry, count: counts.get(entry.date) ?? 0 }));
};

/**
 * Whether the message is currently live: published and less than
 * INFO_MESSAGE_LIFETIME_DAYS old. A published message without a date is
 * treated as live.
 */
export const isInfoMessageLive = (
  message: Pick<InfoMessage, 'isPublished' | 'publishedAt'> | null,
  now: Date = new Date(),
): boolean => {
  if (!message?.isPublished) return false;
  const publishedAt = message.publishedAt?.toDate?.();
  if (!publishedAt) return true;
  return now.getTime() - publishedAt.getTime() < INFO_MESSAGE_LIFETIME_DAYS * DAY_MS;
};

/**
 * Whether a quiz session belongs to `env`. Sessions saved before the `env`
 * field existed have none and count as prod.
 */
export const isSessionFromEnv = (sessionEnv: unknown, env: AppEnv): boolean =>
  (sessionEnv === 'dev' ? 'dev' : 'prod') === env;
