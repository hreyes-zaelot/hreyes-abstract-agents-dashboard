import { useQuery } from '@tanstack/react-query';
import type { CompletedRunSpec } from '@/api/runs';
import { getCompletedRunSpecs } from '@/api/runs';
import { useSpaceStore } from '@/store/space';

export const useCompletedRunSpecs = () => {
  const { activeSpace } = useSpaceStore();

  return useQuery<CompletedRunSpec[]>({
    queryKey: ['completed-run-specs', activeSpace?.id],
    queryFn: async () => {
      const res = await getCompletedRunSpecs();
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch completed run specs');
      }
      return res.data;
    },
    enabled: activeSpace !== null,
  });
};
