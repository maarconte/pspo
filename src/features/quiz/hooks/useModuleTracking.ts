import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getModuleTracking, removeModule, setModuleStatus } from '../api/moduleTracking.api';
import type { ModuleStatus, ModuleTracking } from '../types/moduleTracking.types';

/** The user's saved module statuses and removals, with the two edits of the "My Modules" block. */
export const useModuleTracking = (uid: string | undefined) => {
  const queryClient = useQueryClient();
  const queryKey = ['moduleTracking', uid];

  const query = useQuery<ModuleTracking, Error>({
    queryKey,
    enabled: !!uid,
    queryFn: () => getModuleTracking(uid!),
  });

  const patch = (formation: string, change: (previous: ModuleTracking) => ModuleTracking[string]) =>
    queryClient.setQueryData<ModuleTracking>(queryKey, (previous = {}) => ({
      ...previous,
      [formation]: change(previous),
    }));

  const updateStatus = useMutation({
    mutationFn: ({ formation, status }: { formation: string; status: ModuleStatus }) =>
      setModuleStatus(uid!, formation, status),
    onSuccess: (_, { formation, status }) =>
      patch(formation, (previous) => ({ ...previous[formation], status })),
  });

  const remove = useMutation({
    mutationFn: ({ formation, removedAt }: { formation: string; removedAt: number }) =>
      removeModule(uid!, formation, removedAt),
    onSuccess: (_, { formation, removedAt }) => patch(formation, () => ({ removedAt })),
  });

  return { ...query, updateStatus, remove };
};
