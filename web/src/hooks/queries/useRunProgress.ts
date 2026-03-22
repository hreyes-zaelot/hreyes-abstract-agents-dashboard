import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { RunProgressResponse } from '@/api/runs';
import { getRunProgress } from '@/api/runs';

export const useRunProgress = (
  runId: string | null,
  runStatus: string | null
) => {
  const queryClient = useQueryClient();
  const isRunning = runStatus === 'running';

  return useQuery<RunProgressResponse>({
    queryKey: ['run-progress', runId],
    queryFn: async () => {
      const res = await getRunProgress(runId!);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch run progress');
      }
      const data = res.data;
      // Invalidate list and detail queries when run transitions to terminal state
      if (data.run_status === 'completed' || data.run_status === 'failed') {
        void queryClient.invalidateQueries({ queryKey: ['runs'] });
        void queryClient.invalidateQueries({ queryKey: ['runs', runId] });
      }
      return data;
    },
    enabled: Boolean(runId) && isRunning,
    refetchInterval: isRunning ? 60000 : false,
  });
};
