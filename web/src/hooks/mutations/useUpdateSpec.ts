import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Spec, UpdateSpecRequest } from '@/api/specs';
import { updateSpec } from '@/api/specs';

interface UpdateSpecVariables {
  id: string;
  data: UpdateSpecRequest;
}

export const useUpdateSpec = () => {
  const queryClient = useQueryClient();

  return useMutation<Spec, Error, UpdateSpecVariables>({
    mutationFn: async ({ id, data }) => {
      const res = await updateSpec(id, data);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to update spec');
      }
      return res.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['specs'] });
      queryClient.invalidateQueries({ queryKey: ['spec', variables.id] });
    },
  });
};
