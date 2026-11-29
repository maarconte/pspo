export interface AdminUserRow {
  uid: string;
  name: string;
  email: string;
  createdAt?: Date;
  /** Sessions of the current environment. */
  totalSessions: number;
  /** Session count per module (formation), most played first. */
  sessionsByModule: { module: string; count: number }[];
  /** Sessions per week over the last 4 weeks, oldest first. */
  weeklySessions: number[];
}

/** Minimal session data needed for the users table. */
export interface UserSessionSummary {
  userId: string;
  formation: string;
  timestamp: number;
}
