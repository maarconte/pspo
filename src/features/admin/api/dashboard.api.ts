import {
  collection,
  collectionGroup,
  doc,
  getCountFromServer,
  getDocs,
  onSnapshot,
  query,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../../../lib/firebase/firestore';
import {
  APP_ENV,
  INFO_MESSAGE_DOC_ID,
  MODULES_COLLECTION,
  QUESTIONS_COLLECTION,
  SETTINGS_COLLECTION,
} from '../../../utils/constants';
import type { AdminCounter, InfoMessage } from '../types/dashboard.types';
import { isSessionFromEnv } from '../utils/dashboard.utils';

const COUNTER_COLLECTIONS: Record<AdminCounter, string> = {
  questions: QUESTIONS_COLLECTION,
  users: 'users',
  modules: MODULES_COLLECTION,
};

/** Server-side document count (one read per 1000 docs, no payload). Admin only for `users`. */
export const getCollectionCount = async (counter: AdminCounter): Promise<number> => {
  const snapshot = await getCountFromServer(collection(db, COUNTER_COLLECTIONS[counter]));
  return snapshot.data().count;
};

/**
 * Completion timestamps (ms) of every user's quiz sessions in [start, end).
 * Reads the `quizSessions` collection group (users/{uid}/quizSessions), which
 * needs the admin collection-group rule and the collection-group index on
 * `timestamp` (see firestore.rules / firestore.indexes.json).
 * Visitors' quizzes are not stored, so they are not counted.
 *
 * Dev and prod share this collection, so only sessions of the current
 * environment are kept (see `isSessionFromEnv`). Firestore cannot query a
 * missing field, hence the client-side filter.
 */
export const getQuizTimestampsBetween = async (start: Date, end: Date): Promise<number[]> => {
  const snapshot = await getDocs(
    query(
      collectionGroup(db, 'quizSessions'),
      where('timestamp', '>=', start.getTime()),
      where('timestamp', '<', end.getTime()),
    ),
  );
  return snapshot.docs
    .filter((d) => isSessionFromEnv(d.get('env'), APP_ENV))
    .map((d) => d.get('timestamp'))
    .filter((ts): ts is number => typeof ts === 'number');
};

/** Live info message; `null` when none has been written yet. */
export const subscribeToInfoMessage = (
  onUpdate: (message: InfoMessage | null) => void,
  onError?: (error: Error) => void,
): Unsubscribe =>
  onSnapshot(
    doc(db, SETTINGS_COLLECTION, INFO_MESSAGE_DOC_ID),
    (snapshot) => {
      onUpdate(snapshot.exists() ? (snapshot.data() as InfoMessage) : null);
    },
    (error) => {
      console.error('subscribeToInfoMessage error:', error);
      onError?.(error);
    },
  );
