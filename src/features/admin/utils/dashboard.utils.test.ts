import { describe, expect, it } from 'vitest';
import type { Timestamp } from 'firebase/firestore';
import {
  buildDailyQuizSeries,
  getWindowStart,
  isInfoMessageLive,
  isSessionFromEnv,
  toDayKey,
} from './dashboard.utils';

const ts = (date: Date) => ({ toDate: () => date }) as unknown as Timestamp;

describe('dashboard utils', () => {
  const now = new Date(2026, 10, 28, 15, 30); // 28 Nov 2026, local time

  it('starts the window at local midnight, days - 1 days ago', () => {
    expect(getWindowStart(7, now)).toEqual(new Date(2026, 10, 22, 0, 0, 0, 0));
  });

  it('zero-fills every day of the window, oldest first', () => {
    const series = buildDailyQuizSeries([], 3, now);
    expect(series).toEqual([
      { date: '2026-11-26', count: 0 },
      { date: '2026-11-27', count: 0 },
      { date: '2026-11-28', count: 0 },
    ]);
  });

  it('counts quizzes per local day and ignores those outside the window', () => {
    const series = buildDailyQuizSeries(
      [
        new Date(2026, 10, 28, 0, 5).getTime(),
        new Date(2026, 10, 28, 23, 59).getTime(),
        new Date(2026, 10, 27, 12).getTime(),
        new Date(2026, 10, 20, 12).getTime(), // too old
      ],
      3,
      now,
    );
    expect(series.map((d) => d.count)).toEqual([0, 1, 2]);
  });

  it('crosses month boundaries', () => {
    const series = buildDailyQuizSeries([], 3, new Date(2026, 11, 1, 9));
    expect(series.map((d) => d.date)).toEqual(['2026-11-29', '2026-11-30', '2026-12-01']);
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
  });

  it('keeps only sessions of the current environment, untagged ones counting as prod', () => {
    expect(isSessionFromEnv('prod', 'prod')).toBe(true);
    expect(isSessionFromEnv(undefined, 'prod')).toBe(true);
    expect(isSessionFromEnv('dev', 'prod')).toBe(false);
    expect(isSessionFromEnv('dev', 'dev')).toBe(true);
    expect(isSessionFromEnv(undefined, 'dev')).toBe(false);
  });
});
