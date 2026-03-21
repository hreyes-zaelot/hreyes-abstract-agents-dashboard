import { useQuery } from '@tanstack/react-query';
import type { PipelineListData } from '@/api/github';
import { getSpecsPipelineData } from '@/api/github';

export const useSpecsPipelineData = (enabled: boolean) =>
  useQuery<Record<string, PipelineListData>>({
    queryKey: ['github', 'pipeline', 'specs'],
    queryFn: getSpecsPipelineData,
    enabled,
    staleTime: 30_000, // 30 seconds
  });
