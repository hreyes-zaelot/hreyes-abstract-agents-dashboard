import { useQuery } from '@tanstack/react-query';
import type { GitHubConnectionStatus } from '@/api/github';
import { getGitHubStatus } from '@/api/github';

export const useGitHubConnection = () =>
  useQuery<GitHubConnectionStatus>({
    queryKey: ['github', 'connection'],
    queryFn: getGitHubStatus,
    staleTime: 300_000, // 5 minutes
  });
