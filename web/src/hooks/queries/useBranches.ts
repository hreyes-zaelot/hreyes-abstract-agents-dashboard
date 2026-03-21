import { useQuery } from '@tanstack/react-query';
import { getBranches } from '@/api/github';

export const useBranches = (enabled: boolean) =>
  useQuery<string[], Error>({
    queryKey: ['github', 'branches'],
    queryFn: async () => {
      const res = await getBranches();
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch branches');
      }
      return res.data;
    },
    enabled,
    staleTime: 60_000, // 1 minute
  });
