import type { QuestionStat, QuizSessionStat } from '../../../utils/types';

/** Default pass mark, as on the quiz results (module thresholds are not stored on sessions). */
export const SESSION_PASS_PERCENT = 85;

/** Tab showing every module's sessions. */
export const ALL_MODULES_TAB = 'all';

export interface SessionRow {
  id: string;
  /** Chronological number among the loaded sessions: the oldest is 1. */
  number: number;
  formation: string;
  timestamp: number;
  /** Correct answers over answered questions, as on the quiz results. */
  successPercent: number;
  session: QuizSessionStat;
}

const answeredCount = (details: QuestionStat[] | undefined) =>
  details?.filter((d) => d.userAnswer !== null && d.userAnswer !== undefined).length ?? 0;

/** Success rate (0–100) of a session: correct answers over answered questions. */
export const getSessionSuccessPercent = (session: Pick<QuizSessionStat, 'score' | 'details'>): number => {
  const answered = answeredCount(session.details);
  return answered > 0 ? Math.round((session.score / answered) * 100) : 0;
};

/** Sessions numbered chronologically, latest first. Sessions without an id are skipped. */
export const buildSessionRows = (history: QuizSessionStat[]): SessionRow[] =>
  [...history]
    .filter((s): s is QuizSessionStat & { id: string } => !!s.id)
    .sort((a, b) => a.timestamp - b.timestamp)
    .map((session, index) => ({
      id: session.id,
      number: index + 1,
      formation: session.formation,
      timestamp: session.timestamp,
      successPercent: getSessionSuccessPercent(session),
      session,
    }))
    .reverse();

/** Modules with at least one session, in order of first appearance (latest sessions first). */
export const getSessionModules = (rows: SessionRow[]): string[] => [
  ...new Set(rows.map((row) => row.formation)),
];

/** "3 Mar 2026" */
export const formatSessionDate = (timestamp: number): string =>
  new Date(timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
