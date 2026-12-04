import {
  ROTI_COMMENT_MAX_LENGTH,
  ROTI_COMMENT_MAX_SCORE,
  ROTI_SCORES,
  type RotiEntry,
  type RotiScore,
  type RotiScoreBreakdown,
  type RotiStats,
} from '../types/roti.types';

export const isRotiScore = (value: unknown): value is RotiScore =>
  typeof value === 'number' && (ROTI_SCORES as readonly number[]).includes(value);

export const canComment = (score: RotiScore | null): boolean =>
  score !== null && score <= ROTI_COMMENT_MAX_SCORE;

/** Trims the comment; drops it when empty, too long, or the score is too high. */
export const normalizeComment = (
  score: RotiScore,
  comment?: string,
): string | undefined => {
  if (!canComment(score)) return undefined;
  const trimmed = comment?.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, ROTI_COMMENT_MAX_LENGTH);
};

const toMillis = (entry: RotiEntry): number => entry.createdAt?.toMillis?.() ?? 0;

export const computeRotiStats = (entries: RotiEntry[]): RotiStats => {
  const distribution: Record<RotiScore, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  for (const entry of entries) {
    distribution[entry.score] += 1;
    sum += entry.score;
  }
  return {
    total: entries.length,
    average: entries.length ? sum / entries.length : null,
    distribution,
    comments: entries.filter((e) => e.comment).sort((a, b) => toMillis(b) - toMillis(a)),
  };
};

/**
 * Month identifier (UTC, unpadded, e.g. "2026-11"). Must stay identical to the
 * `request.time` based id built in firestore.rules.
 */
export const getRotiMonthKey = (date: Date = new Date()): string =>
  `${date.getUTCFullYear()}-${date.getUTCMonth() + 1}`;

/** Deterministic document id: one ROTI per signed-in user and month. */
export const getRotiDocId = (uid: string, date: Date = new Date()): string =>
  `${uid}_${getRotiMonthKey(date)}`;

/** Distinct formations found in the ratings, sorted (entries without one are skipped). */
export const listRotiFormations = (entries: RotiEntry[]): string[] =>
  [...new Set(entries.map((e) => e.formation).filter((f): f is string => !!f))].sort();

/**
 * Splits each score's ratings by module, most frequent first (ties by module
 * name). Ratings without a module are grouped under a null formation.
 */
export const computeRotiScoreBreakdown = (entries: RotiEntry[]): RotiScoreBreakdown => {
  const breakdown = Object.fromEntries(
    ROTI_SCORES.map((score) => {
      const counts = new Map<string | null, number>();
      for (const entry of entries) {
        if (entry.score !== score) continue;
        const key = entry.formation || null;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      const sorted = [...counts]
        .map(([formation, count]) => ({ formation, count }))
        .sort(
          (a, b) =>
            b.count - a.count || (a.formation ?? '\uffff').localeCompare(b.formation ?? '\uffff'),
        );
      return [score, sorted];
    }),
  );
  return breakdown as RotiScoreBreakdown;
};
