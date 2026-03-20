import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreateSpecRequest, Spec } from '@/api/specs';
import { createSpec } from '@/api/specs';

export const useCreateSpec = () => {
  const queryClient = useQueryClient();

  return useMutation<Spec, Error, CreateSpecRequest>({
    mutationFn: createSpec,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['specs'] });
    },
  });
};
