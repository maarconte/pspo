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
  toDayKey,
} from './dashboard.utils';

const ts = (date: Date) => ({ toDate: () => date }) as unknown as Timestamp;

describe('dashboard utils', () => {
  const now = new Date(2026, 10, 28, 15, 30); // 28 Nov 2026, local time

  describe('periods', () => {
    it('computes rolling windows ending today', () => {
      expect(getPeriodRange('month', 0, now)).toEqual({ start: new Date(2026, 9, 30), end: new Date(2026, 10, 29) });
      expect(getPeriodRange('quarter', 0, now)).toEqual({ start: new Date(2026, 7, 30), end: new Date(2026, 10, 29) });
      expect(getPeriodRange('year', 0, now)).toEqual({ start: new Date(2025, 11, 1), end: new Date(2026, 11, 1) });
    });

    it('moves by whole windows, across year boundaries', () => {
      expect(getPeriodRange('month', -1, now)).toEqual({ start: new Date(2026, 8, 30), end: new Date(2026, 9, 30) });
      expect(getPeriodRange('quarter', -1, now).end).toEqual(new Date(2026, 7, 30));
      expect(getPeriodRange('year', -1, now)).toEqual({ start: new Date(2024, 11, 1), end: new Date(2025, 11, 1) });
    });

    it('formats the window title', () => {
      expect(formatPeriodTitle('month', getPeriodRange('month', 0, now))).toBe('30 Oct – 28 Nov 2026');
      expect(formatPeriodTitle('quarter', getPeriodRange('quarter', 0, now))).toBe('30 Aug – 28 Nov 2026');
      expect(formatPeriodTitle('year', getPeriodRange('year', 0, now))).toBe('Dec 2025 – Nov 2026');
      const jan = new Date(2027, 0, 10);
      expect(formatPeriodTitle('month', getPeriodRange('month', 0, jan))).toBe('12 Dec 2026 – 10 Jan 2027');
    });
  });

  describe('buildQuizActivity', () => {
    it('has one zero-filled bar per day over the last 30 days', () => {
      const buckets = buildQuizActivity([], 'month', getPeriodRange('month', 0, now));
      expect(buckets).toHaveLength(30);
      expect(buckets[0]).toMatchObject({ key: '2026-10-30', label: '30 Oct', count: 0 });
      expect(buckets[29].key).toBe('2026-11-28');
    });

    it('counts per local day and ignores timestamps outside the window', () => {
      const buckets = buildQuizActivity(
        [
          new Date(2026, 10, 28, 0, 5).getTime(),
          new Date(2026, 10, 28, 23, 59).getTime(),
          new Date(2026, 9, 30).getTime(),
          new Date(2026, 9, 29, 23, 59).getTime(), // day before the window
          new Date(2026, 10, 29).getTime(), // tomorrow
        ],
        'month',
        getPeriodRange('month', 0, now),
      );
      expect(buckets.find((b) => b.key === '2026-11-28')?.count).toBe(2);
      expect(buckets[0].count).toBe(1);
      expect(buckets.reduce((s, b) => s + b.count, 0)).toBe(3);
    });

    it('has 13 full 7-day bars over the quarter, the last one ending today', () => {
      const buckets = buildQuizActivity(
        [new Date(2026, 7, 30, 10).getTime(), new Date(2026, 10, 28, 20).getTime()],
        'quarter',
        getPeriodRange('quarter', 0, now),
      );
      expect(buckets).toHaveLength(13);
      expect(buckets[0]).toMatchObject({ key: '2026-08-30', count: 1, tooltip: '30 Aug – 5 Sept' });
      expect(buckets[12]).toMatchObject({ key: '2026-11-22', count: 1, tooltip: '22 Nov – 28 Nov' });
    });

    it('has one bar per month over the last 12 months', () => {
      const buckets = buildQuizActivity(
        [new Date(2026, 10, 22).getTime(), new Date(2025, 11, 3).getTime()],
        'year',
        getPeriodRange('year', 0, now),
      );
      expect(buckets.map((b) => b.label)).toEqual([
        'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov',
      ]);
      expect(buckets[0]).toMatchObject({ tooltip: 'December 2025', count: 1 });
      expect(buckets[11].count).toBe(1);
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
