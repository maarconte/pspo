import { useQuery } from '@tanstack/react-query';
import { getUserDoc } from '../../admin/api/users.api';
import type { UserCertification } from '../../admin/types/users.types';

/**
 * Modules a user is certified in, from their `users/{uid}` document
 * (readable by the user themselves and by admins).
 */
export const useUserCertifications = (uid: string | undefined) =>
  useQuery<UserCertification[], Error>({
    queryKey: ['userCertifications', uid],
    enabled: !!uid,
    queryFn: async () => (await getUserDoc(uid!))?.certifications ?? [],
  });
