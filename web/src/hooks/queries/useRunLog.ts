import { useQuery } from '@tanstack/react-query';
import type { RunLogResponse } from '@/api/runs';
import { getRunLog } from '@/api/runs';

export const useRunLog = (
  runId: string | null,
  isRunning: boolean,
  isModalOpen: boolean
) =>
  useQuery<RunLogResponse>({
    queryKey: ['run-log', runId],
    queryFn: async () => {
      const res = await getRunLog(runId!);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch run log');
      }
      return res.data;
    },
    enabled: Boolean(runId) && isModalOpen,
    refetchInterval: isRunning && isModalOpen ? 5000 : false,
  });
