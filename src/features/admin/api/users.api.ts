import { collection, collectionGroup, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../../lib/firebase/firestore';
import { APP_ENV } from '../../../utils/constants';
import { isSessionFromEnv } from '../utils/dashboard.utils';
import type { UserRole } from '../../auth/types/roles.types';
import type { UserSessionSummary } from '../types/users.types';

export interface UserDoc {
  uid: string;
  email: string;
  role: UserRole;
  createdAt?: Date;
}

const toUserDoc = (id: string, data: Record<string, unknown>): UserDoc => ({
  uid: id,
  email: typeof data.email === 'string' ? data.email : '',
  role: (data.role as UserRole) || 'client',
  createdAt: (data.createdAt as { toDate?: () => Date } | undefined)?.toDate?.(),
});

/** Accounts with the "client" role (no teachers or developers). Admin only. */
export const getClientUsers = async (): Promise<UserDoc[]> => {
  const snapshot = await getDocs(query(collection(db, 'users'), where('role', '==', 'client')));
  return snapshot.docs.map((d) => toUserDoc(d.id, d.data()));
};

/** One user document, `null` if it does not exist. Admin only (or the user themselves). */
export const getUserDoc = async (uid: string): Promise<UserDoc | null> => {
  const snapshot = await getDoc(doc(db, 'users', uid));
  return snapshot.exists() ? toUserDoc(snapshot.id, snapshot.data()) : null;
};

/**
 * Module and date of every quiz session of the current environment, across all
 * users (`quizSessions` collection group, admin read rule). Dev and prod share
 * the collection, hence the client-side env filter (see `isSessionFromEnv`).
 */
export const getAllSessionSummaries = async (): Promise<UserSessionSummary[]> => {
  const snapshot = await getDocs(collectionGroup(db, 'quizSessions'));
  return snapshot.docs
    .filter((d) => isSessionFromEnv(d.get('env'), APP_ENV))
    .flatMap((d) => {
      // users/{uid}/quizSessions/{id}: the grandparent is the user document.
      const userId = d.ref.parent.parent?.id;
      const timestamp = d.get('timestamp');
      if (!userId || typeof timestamp !== 'number') return [];
      return [{ userId, timestamp, formation: String(d.get('formation') ?? 'Unknown') }];
    });
};
