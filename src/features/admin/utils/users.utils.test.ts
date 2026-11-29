import { describe, expect, it } from 'vitest';
import {
  countSessionsByModule,
  countWeeklySessions,
  getUserDisplayName,
  groupSessionsByUser,
} from './users.utils';

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date(2026, 10, 29, 12).getTime();
const s = (userId: string, formation: string, daysAgo: number) => ({
  userId,
  formation,
  timestamp: NOW - daysAgo * DAY,
});

describe('getUserDisplayName', () => {
  it('uses the display name when set', () => {
    expect(getUserDisplayName('Jane Doe', 'jane@x.com')).toBe('Jane Doe');
  });
  it('falls back to the email prefix', () => {
    expect(getUserDisplayName(null, 'jane@x.com')).toBe('jane');
    expect(getUserDisplayName('  ', 'jane@x.com')).toBe('jane');
  });
});

describe('countSessionsByModule', () => {
  it('counts per module, most played first', () => {
    expect(
      countSessionsByModule([s('u', 'PSM', 1), s('u', 'PSPO-I', 1), s('u', 'PSM', 2)]),
    ).toEqual([
      { module: 'PSM', count: 2 },
      { module: 'PSPO-I', count: 1 },
    ]);
  });
});

describe('countWeeklySessions', () => {
  it('buckets the last 4 weeks, oldest first, and ignores older or future sessions', () => {
    const sessions = [s('u', 'PSM', 0), s('u', 'PSM', 6.9), s('u', 'PSM', 7), s('u', 'PSM', 27), s('u', 'PSM', 28), s('u', 'PSM', -1)];
    expect(countWeeklySessions(sessions, NOW)).toEqual([1, 0, 1, 2]);
  });
});

describe('groupSessionsByUser', () => {
  it('groups sessions by user id', () => {
    const grouped = groupSessionsByUser([s('a', 'PSM', 1), s('b', 'PSM', 1), s('a', 'PSM', 2)]);
    expect(grouped.get('a')).toHaveLength(2);
    expect(grouped.get('b')).toHaveLength(1);
  });
});
