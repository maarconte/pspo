import type { QuizSessionStat } from '../../../utils/types';
import type {
  ModuleStatus,
  ModuleTracking,
  ModuleTrackingRow,
} from '../types/moduleTracking.types';

/**
 * Rows of the "My Modules" block: every module with at least one quiz, latest
 * played first. A removed module stays hidden until a quiz of it completed
 * after the removal. Without a saved status, a module the user declared a
 * certification for is "certified", any other "in progress".
 */
export const buildModuleTrackingRows = (
  sessions: Pick<QuizSessionStat, 'formation' | 'timestamp'>[],
  tracking: ModuleTracking,
  certifiedFormations: string[] = [],
): ModuleTrackingRow[] => {
  const byModule = new Map<string, { count: number; last: number }>();
  for (const { formation, timestamp } of sessions) {
    if (!formation) continue;
    const current = byModule.get(formation) ?? { count: 0, last: 0 };
    byModule.set(formation, { count: current.count + 1, last: Math.max(current.last, timestamp) });
  }

  return [...byModule]
    .filter(([formation, { last }]) => {
      const removedAt = tracking[formation]?.removedAt;
      return removedAt === undefined || last > removedAt;
    })
    .map(([formation, { count, last }]) => {
      const defaultStatus: ModuleStatus = certifiedFormations.includes(formation)
        ? 'certified'
        : 'inProgress';
      return {
        formation,
        status: tracking[formation]?.status ?? defaultStatus,
        quizCount: count,
        lastQuizAt: last,
      };
    })
    .sort((a, b) => b.lastQuizAt - a.lastQuizAt);
};
