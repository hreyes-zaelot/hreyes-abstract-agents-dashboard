import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreateRunRequest, RunDetail, UpdateRunRequest } from '@/api/runs';
import { createRun, deleteRun, executeRun, updateRun } from '@/api/runs';

export const useCreateRun = () => {
  const queryClient = useQueryClient();

  return useMutation<RunDetail, Error, CreateRunRequest>({
    mutationFn: async payload => {
      const res = await createRun(payload);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to create run');
      }
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['runs'] });
      void queryClient.invalidateQueries({ queryKey: ['available-specs'] });
      void queryClient.invalidateQueries({ queryKey: ['completed-run-specs'] });
    },
  });
};

export const useUpdateRun = () => {
  const queryClient = useQueryClient();

  return useMutation<RunDetail, Error, { id: string; body: UpdateRunRequest }>({
    mutationFn: async ({ id, body }) => {
      const res = await updateRun(id, body);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to update run');
      }
      return res.data;
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['runs'] });
      void queryClient.invalidateQueries({ queryKey: ['runs', variables.id] });
      void queryClient.invalidateQueries({ queryKey: ['available-specs'] });
      void queryClient.invalidateQueries({ queryKey: ['completed-run-specs'] });
    },
  });
};

export const useDeleteRun = () => {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: async id => {
      const res = await deleteRun(id);
      if (!res.ok) {
        throw new Error(res.error ?? 'Failed to delete run');
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['runs'] });
      void queryClient.invalidateQueries({ queryKey: ['available-specs'] });
    },
  });
};

export const useExecuteRun = () => {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: async id => {
      const res = await executeRun(id);
      if (!res.ok) {
        throw new Error(res.error ?? 'Failed to execute run');
      }
    },
    onSuccess: (_, id) => {
      void queryClient.invalidateQueries({ queryKey: ['runs'] });
      void queryClient.invalidateQueries({ queryKey: ['runs', id] });
      void queryClient.invalidateQueries({ queryKey: ['completed-run-specs'] });
    },
  });
};
