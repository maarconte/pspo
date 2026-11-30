import { describe, expect, it } from 'vitest';
import type { Timestamp } from 'firebase/firestore';
import {
  buildQuizActivity,
  formatPeriodTitle,
  getPeriodRange,
  getInfoMessageVersion,
  isInfoMessageForUser,
  isInfoMessageLive,
  isSessionFromEnv,
  shiftPeriod,
  toDayKey,
} from './dashboard.utils';

const ts = (date: Date) => ({ toDate: () => date }) as unknown as Timestamp;

describe('dashboard utils', () => {
  const now = new Date(2026, 10, 28, 15, 30); // 28 Nov 2026, local time

  describe('periods', () => {
    it('computes the calendar range of a month, quarter and year', () => {
      expect(getPeriodRange('month', now)).toEqual({ start: new Date(2026, 10, 1), end: new Date(2026, 11, 1) });
      expect(getPeriodRange('quarter', now)).toEqual({ start: new Date(2026, 9, 1), end: new Date(2027, 0, 1) });
      expect(getPeriodRange('year', now)).toEqual({ start: new Date(2026, 0, 1), end: new Date(2027, 0, 1) });
    });

    it('moves by whole periods across year boundaries', () => {
      const jan31 = new Date(2026, 0, 31);
      expect(shiftPeriod('month', jan31, 1)).toEqual(new Date(2026, 1, 1));
      expect(shiftPeriod('quarter', now, 1)).toEqual(new Date(2027, 1, 1));
      expect(getPeriodRange('quarter', shiftPeriod('quarter', now, 1)).start).toEqual(new Date(2027, 0, 1));
      expect(shiftPeriod('year', now, -1).getFullYear()).toBe(2025);
    });

    it('formats the period title', () => {
      expect(formatPeriodTitle('month', now)).toBe('November 2026');
      expect(formatPeriodTitle('quarter', now)).toBe('Q4 2026');
      expect(formatPeriodTitle('year', now)).toBe('2026');
    });
  });

  describe('buildQuizActivity', () => {
    it('has one zero-filled bar per day for a month', () => {
      const buckets = buildQuizActivity([], 'month', now);
      expect(buckets).toHaveLength(30);
      expect(buckets[0]).toMatchObject({ key: '2026-11-01', label: '1', count: 0 });
      expect(buckets[29].key).toBe('2026-11-30');
    });

    it('counts per local day and ignores timestamps outside the period', () => {
      const buckets = buildQuizActivity(
        [
          new Date(2026, 10, 28, 0, 5).getTime(),
          new Date(2026, 10, 28, 23, 59).getTime(),
          new Date(2026, 10, 1).getTime(),
          new Date(2026, 9, 31, 23, 59).getTime(), // previous month
          new Date(2026, 11, 1).getTime(), // next month
        ],
        'month',
        now,
      );
      expect(buckets.find((b) => b.key === '2026-11-28')?.count).toBe(2);
      expect(buckets[0].count).toBe(1);
      expect(buckets.reduce((s, b) => s + b.count, 0)).toBe(3);
    });

    it('uses Monday-based weeks clipped to the quarter', () => {
      const buckets = buildQuizActivity(
        [new Date(2026, 9, 1, 10).getTime(), new Date(2026, 9, 5, 10).getTime(), new Date(2026, 11, 31).getTime()],
        'quarter',
        now,
      );
      // 1 Oct 2026 is a Thursday: the first week is clipped to start on it.
      expect(buckets[0]).toMatchObject({ key: '2026-10-01', count: 1, tooltip: 'Week of 1 Oct – 4 Oct' });
      expect(buckets[1]).toMatchObject({ key: '2026-10-05', count: 1 });
      expect(buckets[buckets.length - 1]).toMatchObject({ key: '2026-12-28', count: 1 });
      expect(buckets[buckets.length - 1].tooltip).toBe('Week of 28 Dec – 31 Dec');
    });

    it('has one bar per month for a year', () => {
      const buckets = buildQuizActivity([new Date(2026, 10, 22).getTime()], 'year', now);
      expect(buckets.map((b) => b.label)).toEqual([
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec',
      ]);
      expect(buckets[10].count).toBe(1);
    });
  });

  it('formats day keys with zero padding', () => {
    expect(toDayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  describe('isInfoMessageLive', () => {
    it('is false when missing or unpublished', () => {
      expect(isInfoMessageLive(null, now)).toBe(false);
      expect(isInfoMessageLive({ isPublished: false, publishedAt: ts(now) }, now)).toBe(false);
    });

    it('is true when published less than 30 days ago, or without a date', () => {
      expect(isInfoMessageLive({ isPublished: true, publishedAt: ts(new Date(2026, 10, 1)) }, now)).toBe(true);
      expect(isInfoMessageLive({ isPublished: true, publishedAt: null }, now)).toBe(true);
    });

    it('expires 30 days after publication', () => {
      expect(isInfoMessageLive({ isPublished: true, publishedAt: ts(new Date(2026, 9, 29, 15, 30)) }, now)).toBe(false);
    });

    it('restarts the 30 days from a more recent edit', () => {
      const old = ts(new Date(2026, 8, 1));
      expect(
        isInfoMessageLive({ isPublished: true, publishedAt: old, updatedAt: ts(new Date(2026, 10, 20)) }, now),
      ).toBe(true);
      expect(isInfoMessageLive({ isPublished: true, publishedAt: old, updatedAt: old }, now)).toBe(false);
    });
  });

  describe('isInfoMessageForUser', () => {
    it('targets signed-in users only with "connected" (the default)', () => {
      expect(isInfoMessageForUser('connected', true)).toBe(true);
      expect(isInfoMessageForUser('connected', false)).toBe(false);
      expect(isInfoMessageForUser(undefined, true)).toBe(true);
      expect(isInfoMessageForUser(undefined, false)).toBe(false);
    });

    it('targets signed-out visitors only with "visitor"', () => {
      expect(isInfoMessageForUser('visitor', false)).toBe(true);
      expect(isInfoMessageForUser('visitor', true)).toBe(false);
    });

    it('targets everyone with "all"', () => {
      expect(isInfoMessageForUser('all', true)).toBe(true);
      expect(isInfoMessageForUser('all', false)).toBe(true);
    });
  });

  describe('getInfoMessageVersion', () => {
    it('is the latest of publication and edit dates', () => {
      const published = new Date(2026, 10, 1);
      const edited = new Date(2026, 10, 10);
      expect(getInfoMessageVersion({ publishedAt: ts(published), updatedAt: ts(edited) })).toBe(edited.getTime());
      expect(getInfoMessageVersion({ publishedAt: ts(edited), updatedAt: ts(published) })).toBe(edited.getTime());
      expect(getInfoMessageVersion({ publishedAt: ts(published) })).toBe(published.getTime());
    });

    it('is null without any date', () => {
      expect(getInfoMessageVersion(null)).toBeNull();
      expect(getInfoMessageVersion({ publishedAt: null, updatedAt: null })).toBeNull();
    });
  });

  it('keeps only sessions of the current environment, untagged ones counting as prod', () => {
    expect(isSessionFromEnv('prod', 'prod')).toBe(true);
    expect(isSessionFromEnv(undefined, 'prod')).toBe(true);
    expect(isSessionFromEnv('dev', 'prod')).toBe(false);
    expect(isSessionFromEnv('dev', 'dev')).toBe(true);
    expect(isSessionFromEnv(undefined, 'dev')).toBe(false);
  });
});
