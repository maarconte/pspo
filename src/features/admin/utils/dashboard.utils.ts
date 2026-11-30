import { INFO_MESSAGE_LIFETIME_DAYS, type AppEnv } from '../../../utils/constants';
import type { ChartPeriod, InfoMessage, InfoMessageAudience, QuizActivityBucket } from '../types/dashboard.types';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Local-time `YYYY-MM-DD` key, so a quiz is counted on the admin's calendar day. */
export const toDayKey = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/** Calendar period [start, end) containing `anchor`, in local time. */
export const getPeriodRange = (period: ChartPeriod, anchor: Date): { start: Date; end: Date } => {
  const y = anchor.getFullYear();
  const m = anchor.getMonth();
  if (period === 'month') return { start: new Date(y, m, 1), end: new Date(y, m + 1, 1) };
  if (period === 'quarter') {
    const q = Math.floor(m / 3) * 3;
    return { start: new Date(y, q, 1), end: new Date(y, q + 3, 1) };
  }
  return { start: new Date(y, 0, 1), end: new Date(y + 1, 0, 1) };
};

/** Anchor moved by `delta` periods (always the 1st of a month, so month lengths never overflow). */
export const shiftPeriod = (period: ChartPeriod, anchor: Date, delta: number): Date => {
  const months = period === 'month' ? 1 : period === 'quarter' ? 3 : 12;
  return new Date(anchor.getFullYear(), anchor.getMonth() + delta * months, 1);
};

/** "November 2026", "Q4 2026" or "2026". */
export const formatPeriodTitle = (period: ChartPeriod, anchor: Date): string => {
  if (period === 'month') {
    return anchor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  }
  if (period === 'quarter') return `Q${Math.floor(anchor.getMonth() / 3) + 1} ${anchor.getFullYear()}`;
  return String(anchor.getFullYear());
};

/** Monday 00:00 (local) of the week containing `date`. */
const startOfWeek = (date: Date): Date => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
};

const shortDate = (date: Date): string =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/**
 * Bucket boundaries of a period: one per day for a month, one per week
 * (Monday-based, clipped to the quarter) for a quarter, one per month for a year.
 */
const getBuckets = (period: ChartPeriod, start: Date, end: Date): Omit<QuizActivityBucket, 'count'>[] => {
  const buckets: Omit<QuizActivityBucket, 'count'>[] = [];

  if (period === 'month') {
    for (let d = new Date(start); d < end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
      buckets.push({ key: toDayKey(d), start: d, label: String(d.getDate()), tooltip: shortDate(d) });
    }
  } else if (period === 'quarter') {
    for (let w = startOfWeek(start); w < end; w = new Date(w.getFullYear(), w.getMonth(), w.getDate() + 7)) {
      const from = w < start ? start : w;
      const last = new Date(w.getFullYear(), w.getMonth(), w.getDate() + 6);
      const to = last >= end ? new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1) : last;
      buckets.push({
        key: toDayKey(from),
        start: from,
        label: shortDate(from),
        tooltip: `Week of ${shortDate(from)} – ${shortDate(to)}`,
      });
    }
  } else {
    for (let m = 0; m < 12; m++) {
      const d = new Date(start.getFullYear(), m, 1);
      buckets.push({
        key: toDayKey(d),
        start: d,
        label: d.toLocaleDateString('en-GB', { month: 'short' }),
        tooltip: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
      });
    }
  }
  return buckets;
};

/**
 * Counts quiz completion timestamps (ms) per bucket of the period containing
 * `anchor`. Empty buckets are kept with a count of 0 so the chart has no gaps;
 * timestamps outside the period are ignored.
 */
export const buildQuizActivity = (
  timestamps: number[],
  period: ChartPeriod,
  anchor: Date,
): QuizActivityBucket[] => {
  const { start, end } = getPeriodRange(period, anchor);
  const buckets = getBuckets(period, start, end).map((b) => ({ ...b, count: 0 }));

  for (const ts of timestamps) {
    if (ts < start.getTime() || ts >= end.getTime()) continue;
    // Last bucket starting at or before the timestamp.
    for (let i = buckets.length - 1; i >= 0; i--) {
      if (buckets[i].start.getTime() <= ts) {
        buckets[i].count += 1;
        break;
      }
    }
  }
  return buckets;
};

/**
 * Version of the message (ms): its latest publication or edit. It starts the
 * INFO_MESSAGE_LIFETIME_DAYS countdown and identifies the message the user
 * already dismissed. `null` when the message has neither date.
 */
export const getInfoMessageVersion = (
  message: Pick<InfoMessage, 'publishedAt' | 'updatedAt'> | null,
): number | null => {
  const dates = [message?.publishedAt, message?.updatedAt]
    .map((ts) => ts?.toDate?.()?.getTime())
    .filter((ms): ms is number => typeof ms === 'number');
  return dates.length > 0 ? Math.max(...dates) : null;
};

/**
 * Whether the message is currently live: published, and its latest
 * publication or edit is less than INFO_MESSAGE_LIFETIME_DAYS old (it then
 * counts as unpublished, with no write needed). A published message without
 * a date is treated as live.
 */
export const isInfoMessageLive = (
  message: Pick<InfoMessage, 'isPublished' | 'publishedAt' | 'updatedAt'> | null,
  now: Date = new Date(),
): boolean => {
  if (!message?.isPublished) return false;
  const version = getInfoMessageVersion(message);
  if (version === null) return true;
  return now.getTime() - version < INFO_MESSAGE_LIFETIME_DAYS * DAY_MS;
};

/**
 * Whether a quiz session belongs to `env`. Sessions saved before the `env`
 * field existed have none and count as prod.
 */
export const isSessionFromEnv = (sessionEnv: unknown, env: AppEnv): boolean =>
  (sessionEnv === 'dev' ? 'dev' : 'prod') === env;

/**
 * Whether the message targets this user: "all" messages are shown to
 * everyone, "connected" ones to signed-in users only, "visitor" ones to
 * signed-out visitors only. Messages saved without an audience target
 * signed-in users (the default).
 */
export const isInfoMessageForUser = (
  audience: InfoMessageAudience | undefined,
  isSignedIn: boolean,
): boolean => {
  const target = audience ?? 'connected';
  if (target === 'all') return true;
  return (target === 'connected') === isSignedIn;
};
