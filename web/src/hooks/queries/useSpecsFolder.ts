import { useQuery } from '@tanstack/react-query';
import type { FolderSpec } from '@/api/specs';
import { getSpecsFolder } from '@/api/specs';

export const useSpecsFolder = () =>
  useQuery<FolderSpec[]>({
    queryKey: ['specs', 'folder'],
    queryFn: () => getSpecsFolder(),
    staleTime: 30_000,
  });
