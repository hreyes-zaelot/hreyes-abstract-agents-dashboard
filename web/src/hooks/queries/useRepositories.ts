import { useQuery } from '@tanstack/react-query';
import type { GitHubRepository } from '@/api/github';
import { getRepositories } from '@/api/github';

export const useRepositories = (enabled: boolean) =>
  useQuery<GitHubRepository[]>({
    queryKey: ['github', 'repositories'],
    queryFn: getRepositories,
    enabled,
  });
