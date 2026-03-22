import { useQuery } from '@tanstack/react-query';
import { getSpaces } from '@/api/spaces';
import type { Space } from '@/api/spaces/types';
import { useAuthStore } from '@/store/auth';

export const useSpaces = () => {
  const token = useAuthStore(state => state.token);

  return useQuery<Space[]>({
    queryKey: ['spaces'],
    queryFn: async () => {
      const res = await getSpaces();
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch spaces');
      }
      return res.data;
    },
    enabled: token !== null,
  });
};
