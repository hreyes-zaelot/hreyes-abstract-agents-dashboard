import { useQuery } from '@tanstack/react-query';
import type { RunListItem } from '@/api/runs';
import { getRuns } from '@/api/runs';
import { useSpaceStore } from '@/store/space';

export const useRuns = () => {
  const { activeSpace } = useSpaceStore();

  return useQuery<RunListItem[]>({
    queryKey: ['runs', activeSpace?.id],
    queryFn: async () => {
      const res = await getRuns();
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch runs');
      }
      return res.data;
    },
  });
};
