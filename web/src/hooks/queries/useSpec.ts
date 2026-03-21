import { useQuery } from '@tanstack/react-query';
import type { Spec } from '@/api/specs';
import { getSpec } from '@/api/specs';

export const useSpec = (id: string | null) =>
  useQuery<Spec, Error>({
    queryKey: ['specs', id],
    queryFn: async () => {
      const res = await getSpec(id as string);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch spec');
      }
      return res.data;
    },
    enabled: Boolean(id),
  });
