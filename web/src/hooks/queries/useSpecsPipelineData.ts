import { useQuery } from '@tanstack/react-query';
import type { PipelineListData } from '@/api/github';
import { getSpecsPipelineData } from '@/api/github';

export const useSpecsPipelineData = (
  enabled: boolean,
  spaceId: string | undefined
) =>
  useQuery<Record<string, PipelineListData>>({
    queryKey: ['github', 'pipeline', 'specs', spaceId],
    queryFn: async () => {
      const res = await getSpecsPipelineData();
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch pipeline data');
      }
      return res.data;
    },
    enabled,
    staleTime: 30_000, // 30 seconds
  });
