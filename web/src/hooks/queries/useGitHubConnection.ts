import { useQuery } from '@tanstack/react-query';
import type { GitHubConnectionStatus } from '@/api/github';
import { getGitHubStatus } from '@/api/github';

export const useGitHubConnection = () =>
  useQuery<GitHubConnectionStatus>({
    queryKey: ['github', 'connection'],
    queryFn: async () => {
      const res = await getGitHubStatus();
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch GitHub status');
      }
      return res.data;
    },
    staleTime: 300_000, // 5 minutes
  });
