import { useQuery } from '@tanstack/react-query';
import { getCompletedSpecs } from '@/api/specs';

export const useCompletedSpecs = () =>
  useQuery<string[]>({
    queryKey: ['specs', 'completed'],
    queryFn: () => getCompletedSpecs(),
    staleTime: 30_000,
  });
