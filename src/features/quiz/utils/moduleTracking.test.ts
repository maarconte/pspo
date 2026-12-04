import { describe, expect, it } from 'vitest';
import { buildModuleTrackingRows } from './moduleTracking';

const s = (formation: string, timestamp: number) => ({ formation, timestamp });

describe('buildModuleTrackingRows', () => {
  it('lists each module with at least one quiz, latest played first, in progress by default', () => {
    const rows = buildModuleTrackingRows([s('psm', 10), s('pspo-I', 30), s('psm', 20)], {});
    expect(rows).toEqual([
      { formation: 'pspo-I', status: 'inProgress', quizCount: 1, lastQuizAt: 30 },
      { formation: 'psm', status: 'inProgress', quizCount: 2, lastQuizAt: 20 },
    ]);
  });

  it('uses the saved status, else "certified" for a declared certification', () => {
    const rows = buildModuleTrackingRows(
      [s('psm', 10), s('pspo-I', 20), s('apo', 30)],
      { psm: { status: 'later' } },
      ['pspo-I'],
    );
    expect(rows.map((r) => [r.formation, r.status])).toEqual([
      ['apo', 'inProgress'],
      ['pspo-I', 'certified'],
      ['psm', 'later'],
    ]);
  });

  it('hides a removed module until a quiz completed after the removal', () => {
    const sessions = [s('psm', 10), s('pspo-I', 20)];
    expect(buildModuleTrackingRows(sessions, { psm: { removedAt: 15 } }).map((r) => r.formation)).toEqual([
      'pspo-I',
    ]);
    expect(
      buildModuleTrackingRows([...sessions, s('psm', 40)], { psm: { removedAt: 15 } }).map((r) => r.formation),
    ).toEqual(['psm', 'pspo-I']);
  });

  it('skips sessions without a module', () => {
    expect(buildModuleTrackingRows([s('', 10)], {})).toEqual([]);
  });
});
