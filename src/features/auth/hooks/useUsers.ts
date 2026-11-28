import { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { UserRole } from '../types/roles.types';
import { roleService } from '../api/roleService';

export interface UserData {
	uid: string;
	email: string;
	role: UserRole;
	createdAt?: Date;
	updatedAt?: Date;
	/** Last session refresh (or sign-in) from Firebase Auth: null = never signed in, undefined = unavailable. */
	lastActiveAt?: Date | null;
}

/** Last activity dates; an empty map if the Cloud Function fails, so the list still loads. */
const fetchLastActivity = async (): Promise<Record<string, string | null>> => {
	try {
		return await roleService.getUsersLastActivity();
	} catch (err) {
		console.warn('Unable to load last activity dates:', err);
		return {};
	}
};

/**
 * Hook to retrieve the list of all users
 * Reserved for dev users
 */
export const useUsers = () => {
	const [users, setUsers] = useState<UserData[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const fetchUsers = async () => {
		setLoading(true);
		setError(null);

		try {
			const usersCollection = collection(db, 'users');
			const [usersSnapshot, lastActivity] = await Promise.all([
				getDocs(usersCollection),
				fetchLastActivity(),
			]);

			const usersData: UserData[] = usersSnapshot.docs.map(doc => {
				const data = doc.data();
				return {
					uid: doc.id,
					email: data.email || '',
					role: data.role || 'client',
					createdAt: data.createdAt?.toDate(),
					updatedAt: data.updatedAt?.toDate(),
					lastActiveAt:
						doc.id in lastActivity
							? lastActivity[doc.id] ? new Date(lastActivity[doc.id] as string) : null
							: undefined,
				};
			});

			setUsers(usersData);
		} catch (err: any) {
			console.error('Error fetching users:', err);
			setError(err.message || 'Failed to fetch users');
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchUsers();
	}, []);

	return {
		users,
		loading,
		error,
		refetch: fetchUsers,
	};
};
