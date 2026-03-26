import { useQuery } from '@tanstack/react-query';
import { getAvailableSpecs } from '@/api/runs';
import { useSpaceStore } from '@/store/space';

export const useAvailableSpecs = (currentRunId?: string) => {
  const { activeSpace } = useSpaceStore();

  return useQuery<Array<{ id: string; title: string }>>({
    queryKey: ['available-specs', activeSpace?.id, currentRunId],
    queryFn: async () => {
      const res = await getAvailableSpecs(currentRunId);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch available specs');
      }
      return res.data;
    },
  });
};
