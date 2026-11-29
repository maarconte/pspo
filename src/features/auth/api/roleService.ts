import { getFunctions, httpsCallable } from 'firebase/functions';
import { UserRole } from '../types/roles.types';

const functions = getFunctions();

interface SetUserRoleParams {
	userId: string;
	role: UserRole;
}

export interface UserAuthProfile {
	displayName: string | null;
	photoURL: string | null;
	/** Last session refresh (or sign-in), ISO string; null if never signed in. Missing before the function update is deployed. */
	lastActiveAt?: string | null;
}

interface SetUserRoleResponse {
	success: boolean;
	message: string;
}

/**
 * Service to manage user roles via Cloud Functions
 */
export const roleService = {
	/**
	 * Assigns a role to a user
	 * Requires "dev" role
	 */
	setUserRole: async (userId: string, role: UserRole): Promise<SetUserRoleResponse> => {
		const setUserRole = httpsCallable<SetUserRoleParams, SetUserRoleResponse>(
			functions,
			'setUserRole'
		);

		try {
			const result = await setUserRole({ userId, role });
			return result.data;
		} catch (error: any) {
			console.error('Error assigning role:', error);
			throw new Error(error.message || 'Failed to assign role');
		}
	},

	/**
	 * Deletes a user and all their data
	 * Requires "dev" role, or "admin" role for "client" accounts
	 */
	deleteUser: async (userId: string): Promise<SetUserRoleResponse> => {
		const deleteUserFunc = httpsCallable<{ userId: string }, SetUserRoleResponse>(
			functions,
			'deleteUser'
		);

		try {
			const result = await deleteUserFunc({ userId });
			return result.data;
		} catch (error: any) {
			console.error('Error deleting user:', error);
			throw new Error(error.message || 'Failed to delete user');
		}
	},

	/**
	 * Last activity of every user, from Firebase Auth: last session refresh,
	 * or last sign-in if none (ISO string, null if never signed in)
	 * Requires "dev" role
	 */
	getUsersLastActivity: async (): Promise<Record<string, string | null>> => {
		const getLastActivity = httpsCallable<void, Record<string, string | null>>(
			functions,
			'getUsersLastActivity'
		);
		const result = await getLastActivity();
		return result.data;
	},

	/**
	 * Display name and photo of every user, from Firebase Auth
	 * Requires "admin" or "dev" role
	 */
	getUsersProfiles: async (): Promise<Record<string, UserAuthProfile>> => {
		const getProfiles = httpsCallable<void, Record<string, UserAuthProfile>>(
			functions,
			'getUsersProfiles'
		);
		const result = await getProfiles();
		return result.data;
	},
};
