import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreateSpecRequest, Spec } from '@/api/specs';
import { createSpec } from '@/api/specs';

export const useCreateSpec = () => {
  const queryClient = useQueryClient();

  return useMutation<Spec, Error, CreateSpecRequest>({
    mutationFn: async body => {
      const res = await createSpec(body);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to create spec');
      }
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['specs'] });
    },
  });
};
