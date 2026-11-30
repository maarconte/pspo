import { collection, collectionGroup, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../../lib/firebase/firestore';
import type { UserRole } from '../../auth/types/roles.types';
import type { UserCertification, UserSessionSummary } from '../types/users.types';

export interface UserDoc {
  uid: string;
  email: string;
  role: UserRole;
  createdAt?: Date;
  certifications: UserCertification[];
}

const toUserDoc = (id: string, data: Record<string, unknown>): UserDoc => ({
  uid: id,
  email: typeof data.email === 'string' ? data.email : '',
  role: (data.role as UserRole) || 'client',
  createdAt: (data.createdAt as { toDate?: () => Date } | undefined)?.toDate?.(),
  certifications: Array.isArray(data.certifications)
    ? data.certifications.flatMap((c: { module?: unknown; certifiedAt?: { toDate?: () => Date } }) =>
        typeof c?.module === 'string' ? [{ module: c.module, certifiedAt: c.certifiedAt?.toDate?.() }] : [],
      )
    : [],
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
 * Module and date of every completed quiz, across all users (`quizSessions`
 * collection group, admin read rule). Unlike the dashboard chart, quizzes are
 * not filtered by environment: the table must match what the user's profile
 * shows, and most stored sessions predate the `env` field.
 */
export const getAllSessionSummaries = async (): Promise<UserSessionSummary[]> => {
  const snapshot = await getDocs(collectionGroup(db, 'quizSessions'));
  return snapshot.docs.flatMap((d) => {
    // users/{uid}/quizSessions/{id}: the grandparent is the user document.
    const userId = d.ref.parent.parent?.id;
    const timestamp = d.get('timestamp');
    if (!userId || typeof timestamp !== 'number') return [];
    return [{ userId, timestamp, formation: String(d.get('formation') ?? 'Unknown') }];
  });
};
