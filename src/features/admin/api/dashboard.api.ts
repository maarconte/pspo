import {
  collection,
  collectionGroup,
  doc,
  getCountFromServer,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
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
import type { AdminCounter, InfoMessage, InfoMessageAudience } from '../types/dashboard.types';
import { isSessionFromEnv } from '../utils/dashboard.utils';
import type { UserRole } from '../../auth/types/roles.types';

const COUNTER_COLLECTIONS: Record<AdminCounter, string> = {
  questions: QUESTIONS_COLLECTION,
  users: 'users',
  modules: MODULES_COLLECTION,
};

/**
 * Only accounts with this role are counted in the admin stats: teacher (admin)
 * and dev accounts are used for testing and would skew them.
 */
const STATS_ROLE: UserRole = 'client';

const statsUsersQuery = () => query(collection(db, 'users'), where('role', '==', STATS_ROLE));

/**
 * Server-side document count (one read per 1000 docs, no payload). Users are
 * limited to STATS_ROLE accounts. Admin only for `users`.
 */
export const getCollectionCount = async (counter: AdminCounter): Promise<number> => {
  const target =
    counter === 'users' ? statsUsersQuery() : collection(db, COUNTER_COLLECTIONS[counter]);
  const snapshot = await getCountFromServer(target);
  return snapshot.data().count;
};

/**
 * Completion timestamps (ms) of every user's quiz sessions in [start, end).
 * Reads the `quizSessions` collection group (users/{uid}/quizSessions), which
 * needs the admin collection-group rule and the collection-group index on
 * `timestamp` (see firestore.rules / firestore.indexes.json).
 * Visitors' quizzes are not stored, so they are not counted, and only
 * sessions of STATS_ROLE accounts are kept (teacher and dev accounts are test
 * accounts; accounts without a users document are excluded too).
 *
 * Dev and prod share this collection, so only sessions of the current
 * environment are kept (see `isSessionFromEnv`). Firestore cannot query a
 * missing field, hence the client-side filter.
 */
export const getQuizTimestampsBetween = async (start: Date, end: Date): Promise<number[]> => {
  const [sessions, statsUsers] = await Promise.all([
    getDocs(
      query(
        collectionGroup(db, 'quizSessions'),
        where('timestamp', '>=', start.getTime()),
        where('timestamp', '<', end.getTime()),
      ),
    ),
    getDocs(statsUsersQuery()),
  ]);
  const statsUserIds = new Set(statsUsers.docs.map((d) => d.id));

  return sessions.docs
    // users/{uid}/quizSessions/{id}: the grandparent is the user document.
    .filter((d) => statsUserIds.has(d.ref.parent.parent?.id ?? ''))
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

/**
 * Publishes or unpublishes the info message. Publishing stamps `publishedAt`,
 * which restarts the INFO_MESSAGE_LIFETIME_DAYS countdown and shows the
 * popup again to users who dismissed the previous version. Admin only.
 */
export const setInfoMessagePublished = (isPublished: boolean): Promise<void> =>
  setDoc(
    doc(db, SETTINGS_COLLECTION, INFO_MESSAGE_DOC_ID),
    isPublished ? { isPublished, publishedAt: serverTimestamp() } : { isPublished },
    { merge: true },
  );

/**
 * Saves the info message's title and text and publishes it (default status
 * after an edit). `updatedAt` restarts the INFO_MESSAGE_LIFETIME_DAYS countdown
 * and shows the popup again to users who closed the previous version. Admin only.
 */
export const saveInfoMessage = (content: Pick<InfoMessage, 'title' | 'message'>): Promise<void> =>
  setDoc(
    doc(db, SETTINGS_COLLECTION, INFO_MESSAGE_DOC_ID),
    { ...content, isPublished: true, updatedAt: serverTimestamp() },
    { merge: true },
  );

/** Sets who sees the info message popup (signed-in users or visitors). Admin only. */
export const setInfoMessageAudience = (audience: InfoMessageAudience): Promise<void> =>
  setDoc(doc(db, SETTINGS_COLLECTION, INFO_MESSAGE_DOC_ID), { audience }, { merge: true });
