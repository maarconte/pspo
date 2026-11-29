export interface AdminUserRow {
  uid: string;
  name: string;
  email: string;
  createdAt?: Date;
  /** Quizzes completed in the current environment (one saved session = one completed quiz). */
  totalQuizzes: number;
  /** Completed quizzes per module (formation), most played first. */
  quizzesByModule: { module: string; count: number }[];
  /** Quizzes completed per week over the last 4 weeks, oldest first (one saved session = one completed quiz). */
  weeklyQuizzes: number[];
}

/** Minimal session data needed for the users table. */
export interface UserSessionSummary {
  userId: string;
  formation: string;
  timestamp: number;
}
