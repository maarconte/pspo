import { useQuery } from '@tanstack/react-query';
import { roleService, type UserAuthProfile } from '../../auth/api/roleService';
import { getQuizSessions } from '../../../lib/firebase/stats';
import { getAllSessionSummaries, getClientUsers, getUserDoc } from '../api/users.api';
import type { AdminUserRow } from '../types/users.types';
import {
  countSessionsByModule,
  countWeeklySessions,
  getUserDisplayName,
  groupSessionsByUser,
} from '../utils/users.utils';

export const ADMIN_USERS_QUERY_KEY = ['admin', 'users'] as const;

/** Display names from Firebase Auth; an empty map if the Cloud Function fails, so the table still loads. */
const fetchProfiles = async (): Promise<Record<string, UserAuthProfile>> => {
  try {
    return await roleService.getUsersProfiles();
  } catch (err) {
    console.warn('Unable to load user display names:', err);
    return {};
  }
};

/** Client accounts with their session stats, for the admin Users tab. */
export const useAdminUsers = () =>
  useQuery({
    queryKey: ADMIN_USERS_QUERY_KEY,
    queryFn: async (): Promise<AdminUserRow[]> => {
      const [users, sessions, profiles] = await Promise.all([
        getClientUsers(),
        getAllSessionSummaries(),
        fetchProfiles(),
      ]);
      const byUser = groupSessionsByUser(sessions);
      const now = Date.now();

      return users.map((user) => {
        const userSessions = byUser.get(user.uid) ?? [];
        const lastActive = profiles[user.uid]?.lastActiveAt;
        return {
          uid: user.uid,
          name: getUserDisplayName(profiles[user.uid]?.displayName, user.email),
          email: user.email,
          createdAt: user.createdAt,
          certifications: user.certifications,
          lastActiveAt:
            lastActive === undefined ? undefined : lastActive ? new Date(lastActive) : null,
          totalQuizzes: userSessions.length,
          quizzesByModule: countSessionsByModule(userSessions),
          weeklyQuizzes: countWeeklySessions(userSessions, now),
        };
      });
    },
  });

/** Another user's profile data (identity + quiz history), for the admin profile page. */
export const useAdminUserProfile = (uid: string | undefined) =>
  useQuery({
    queryKey: [...ADMIN_USERS_QUERY_KEY, 'profile', uid],
    enabled: !!uid,
    queryFn: async () => {
      const [userDoc, profiles] = await Promise.all([getUserDoc(uid!), fetchProfiles()]);
      if (!userDoc) return null;
      return {
        user: {
          uid: userDoc.uid,
          email: userDoc.email,
          displayName: getUserDisplayName(profiles[uid!]?.displayName, userDoc.email),
          photoURL: profiles[uid!]?.photoURL ?? null,
          role: userDoc.role,
        },
      };
    },
  });

/** Quiz history of any user (admin read rule on users/{uid}/quizSessions). */
export const useUserQuizHistory = (uid: string | undefined) =>
  useQuery({
    queryKey: ['quizHistory', uid],
    enabled: !!uid,
    queryFn: () => getQuizSessions(uid!),
  });
