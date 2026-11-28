import type { Timestamp } from 'firebase/firestore';

/** Who sees the published info message: signed-in users only, or every visitor. */
export type InfoMessageAudience = 'connected' | 'visitor';

/** Admin info message, stored in `SETTINGS_COLLECTION/INFO_MESSAGE_DOC_ID`. */
export interface InfoMessage {
  title: string;
  message: string;
  isPublished: boolean;
  /** Set when the message is published; it expires INFO_MESSAGE_LIFETIME_DAYS later. */
  publishedAt?: Timestamp | null;
  audience: InfoMessageAudience;
  updatedAt?: Timestamp | null;
}

/** Collections counted on the admin dashboard. */
export type AdminCounter = 'questions' | 'users' | 'modules';

/** Number of quizzes completed on one day (`date` is a local `YYYY-MM-DD` key). */
export interface DailyQuizCount {
  date: string;
  count: number;
}
