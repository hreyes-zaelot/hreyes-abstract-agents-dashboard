import { useQuery } from '@tanstack/react-query';
import { getCompletedSpecs } from '@/api/specs';

export const useCompletedSpecs = (spaceId: string | undefined) =>
  useQuery<string[]>({
    queryKey: ['specs', 'completed', spaceId],
    queryFn: async () => {
      const res = await getCompletedSpecs();
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch completed specs');
      }
      return res.data;
    },
    staleTime: 30_000,
  });
