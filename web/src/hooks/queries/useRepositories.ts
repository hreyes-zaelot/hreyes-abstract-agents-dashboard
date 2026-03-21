import { useQuery } from '@tanstack/react-query';
import type { GitHubRepository } from '@/api/github';
import { getRepositories } from '@/api/github';

export const useRepositories = (enabled: boolean) =>
  useQuery<GitHubRepository[]>({
    queryKey: ['github', 'repositories'],
    queryFn: async () => {
      const res = await getRepositories();
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch repositories');
      }
      return res.data;
    },
    enabled,
  });
