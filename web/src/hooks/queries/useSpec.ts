import { useQuery } from '@tanstack/react-query';
import type { Spec } from '@/api/specs';
import { getSpec } from '@/api/specs';

export const useSpec = (id: string | null) =>
  useQuery<Spec, Error>({
    queryKey: ['specs', id],
    queryFn: () => getSpec(id as string),
    enabled: Boolean(id),
  });
