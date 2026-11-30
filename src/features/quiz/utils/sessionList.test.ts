import { describe, expect, it } from 'vitest';
import type { QuizSessionStat } from '../../../utils/types';
import {
  buildSessionRows,
  formatSessionDate,
  getSessionModules,
  getSessionSuccessPercent,
} from './sessionList';

const detail = (userAnswer: unknown, isCorrect: boolean) => ({
  questionId: 'q',
  timeSpentMs: 0,
  isCorrect,
  userAnswer,
  isBookmarked: false,
});

const session = (id: string, formation: string, timestamp: number, score = 1): QuizSessionStat => ({
  id,
  userId: 'u',
  formation,
  score,
  totalQuestions: 2,
  averageTimeMs: 0,
  totalTimeMs: 0,
  timestamp,
  details: [detail(0, true), detail(1, false)],
});

describe('sessionList', () => {
  it('computes the rate over answered questions only', () => {
    expect(getSessionSuccessPercent({ score: 1, details: [detail(0, true), detail(null, false)] })).toBe(100);
    expect(getSessionSuccessPercent({ score: 1, details: [detail(0, true), detail(2, false)] })).toBe(50);
    expect(getSessionSuccessPercent({ score: 0, details: [detail(null, false)] })).toBe(0);
  });

  it('numbers sessions chronologically and lists the latest first', () => {
    const rows = buildSessionRows([session('b', 'PSM-I', 200), session('a', 'pspo-I', 100), session('c', 'pspo-I', 300)]);
    expect(rows.map((r) => [r.id, r.number])).toEqual([
      ['c', 3],
      ['b', 2],
      ['a', 1],
    ]);
  });

  it('skips sessions without an id', () => {
    expect(buildSessionRows([{ ...session('x', 'PSM-I', 1), id: undefined }])).toEqual([]);
  });

  it('lists the modules played, without duplicates', () => {
    const rows = buildSessionRows([session('a', 'pspo-I', 100), session('b', 'PSM-I', 200), session('c', 'pspo-I', 300)]);
    expect(getSessionModules(rows)).toEqual(['pspo-I', 'PSM-I']);
  });

  it('formats the date as "3 Mar 2026"', () => {
    expect(formatSessionDate(new Date(2026, 2, 3, 10).getTime())).toBe('3 Mar 2026');
  });
});
