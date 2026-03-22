import { useQuery } from '@tanstack/react-query';
import type { RunDetail } from '@/api/runs';
import { getRun } from '@/api/runs';

export const useRun = (runId: string | null) =>
  useQuery<RunDetail>({
    queryKey: ['runs', runId],
    queryFn: async () => {
      const res = await getRun(runId!);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch run');
      }
      return res.data;
    },
    enabled: Boolean(runId),
  });
