import { useQuery } from '@tanstack/react-query';
import type { FolderSpec } from '@/api/specs';
import { getSpecsFolder } from '@/api/specs';

export const useSpecsFolder = () =>
  useQuery<FolderSpec[]>({
    queryKey: ['specs', 'folder'],
    queryFn: async () => {
      const res = await getSpecsFolder();
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch specs folder');
      }
      return res.data;
    },
    staleTime: 30_000,
  });
