import { useQuery } from '@tanstack/react-query';
import type { BranchCommitsResponse } from '@/api/github';
import { getSpecBranchCommits } from '@/api/github';

export const useSpecBranchCommits = (
  specId: string | null,
  parentBranch?: string
) =>
  useQuery<BranchCommitsResponse, Error>({
    queryKey: ['github', 'commits', specId, parentBranch],
    queryFn: async () => {
      const res = parentBranch
        ? await getSpecBranchCommits(specId as string, {
            parent_branch: parentBranch,
          })
        : await getSpecBranchCommits(specId as string);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch branch commits');
      }
      return res.data;
    },
    enabled: Boolean(specId),
  });
