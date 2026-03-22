import { useQuery } from '@tanstack/react-query';
import type { SpecFileFromBranch } from '@/api/github';
import { getSpecFileFromBranch } from '@/api/github';

export const useSpecBranchFile = (branchName: string | null) =>
  useQuery<SpecFileFromBranch, Error>({
    queryKey: ['github', 'spec-file', branchName],
    queryFn: async () => {
      const res = await getSpecFileFromBranch(branchName!);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch spec file from branch');
      }
      return res.data;
    },
    enabled: Boolean(branchName),
  });
