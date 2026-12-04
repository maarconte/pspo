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

/** Days covered by the rolling month and quarter windows (the year one covers 12 calendar months). */
export const PERIOD_DAYS: Record<Exclude<ChartPeriod, 'year'>, number> = { month: 30, quarter: 91 };

/** Length of a quarter bucket, in days (91 days = 13 full weeks). */
const QUARTER_BUCKET_DAYS = 7;

const addDays = (date: Date, days: number): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** Local range of a chart window. */
export interface PeriodRange {
  /** First day included (00:00 local). */
  start: Date;
  /** Day after the last one (00:00 local), excluded. */
  end: Date;
}

/**
 * Rolling window [start, end) in local time. Offset 0 ends today (included):
 * the last 30 days for "month", the last 91 days (13 weeks) for "quarter",
 * the last 12 months, current one included, for "year". Offset -1 is the
 * window right before, and so on.
 */
export const getPeriodRange = (
  period: ChartPeriod,
  offset = 0,
  today: Date = new Date(),
): PeriodRange => {
  if (period === 'year') {
    const end = new Date(today.getFullYear(), today.getMonth() + 1 + 12 * offset, 1);
    return { start: new Date(end.getFullYear(), end.getMonth() - 12, 1), end };
  }
  const days = PERIOD_DAYS[period];
  const end = addDays(today, 1 + days * offset);
  return { start: addDays(end, -days), end };
};

const shortDate = (date: Date): string =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

const shortDateWithYear = (date: Date): string =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const monthWithYear = (date: Date): string =>
  date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });

/** "6 Nov – 5 Dec 2026", "6 Dec 2025 – 4 Jan 2026", or "Jan 2026 – Dec 2026" for a year. */
export const formatPeriodTitle = (period: ChartPeriod, { start, end }: PeriodRange): string => {
  const last = addDays(end, -1);
  if (period === 'year') return `${monthWithYear(start)} – ${monthWithYear(last)}`;
  const from = start.getFullYear() === last.getFullYear() ? shortDate(start) : shortDateWithYear(start);
  return `${from} – ${shortDateWithYear(last)}`;
};

/**
 * Bucket boundaries of a window: one per day for a month, one per 7 days
 * (ending on the window's last day) for a quarter, one per month for a year.
 */
const getBuckets = (period: ChartPeriod, { start, end }: PeriodRange): Omit<QuizActivityBucket, 'count'>[] => {
  const buckets: Omit<QuizActivityBucket, 'count'>[] = [];

  if (period === 'month') {
    for (let d = start; d < end; d = addDays(d, 1)) {
      buckets.push({ key: toDayKey(d), start: d, label: shortDate(d), tooltip: shortDate(d) });
    }
  } else if (period === 'quarter') {
    for (let d = start; d < end; d = addDays(d, QUARTER_BUCKET_DAYS)) {
      const last = addDays(d, QUARTER_BUCKET_DAYS - 1);
      buckets.push({
        key: toDayKey(d),
        start: d,
        label: shortDate(d),
        tooltip: `${shortDate(d)} – ${shortDate(last)}`,
      });
    }
  } else {
    for (let d = start; d < end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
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
 * Counts quiz completion timestamps (ms) per bucket of the window. Empty
 * buckets are kept with a count of 0 so the chart has no gaps; timestamps
 * outside the window are ignored.
 */
export const buildQuizActivity = (
  timestamps: number[],
  period: ChartPeriod,
  range: PeriodRange,
): QuizActivityBucket[] => {
  const { start, end } = range;
  const buckets = getBuckets(period, range).map((b) => ({ ...b, count: 0 }));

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
