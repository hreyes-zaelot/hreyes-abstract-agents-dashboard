import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createSpace, updateSpace } from '@/api/spaces';
import type {
  CreateSpacePayload,
  Space,
  UpdateSpacePayload,
} from '@/api/spaces/types';

export const useCreateSpace = () => {
  const queryClient = useQueryClient();

  return useMutation<Space, Error, CreateSpacePayload>({
    mutationFn: async payload => {
      const res = await createSpace(payload);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to create space');
      }
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['spaces'] });
    },
  });
};

export const useUpdateSpace = () => {
  const queryClient = useQueryClient();

  return useMutation<Space, Error, { id: string; body: UpdateSpacePayload }>({
    mutationFn: async ({ id, body }) => {
      const res = await updateSpace(id, body);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to update space');
      }
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['spaces'] });
    },
  });
};
