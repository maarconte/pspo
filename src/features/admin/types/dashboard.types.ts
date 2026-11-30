import type { Timestamp } from 'firebase/firestore';

/** Who sees the published info message: everyone, signed-in users only, or signed-out visitors only. */
export type InfoMessageAudience = 'all' | 'connected' | 'visitor';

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

/** Granularity of the quiz activity chart. */
export type ChartPeriod = 'month' | 'quarter' | 'year';

/** One bar of the quiz activity chart. */
export interface QuizActivityBucket {
  /** Local `YYYY-MM-DD` of the bucket's first day. */
  key: string;
  start: Date;
  /** Axis label ("12", "6 Oct", "Nov"). */
  label: string;
  /** Tooltip title ("12 Nov", "Week of 6 Oct – 12 Oct", "November 2026"). */
  tooltip: string;
  count: number;
}
