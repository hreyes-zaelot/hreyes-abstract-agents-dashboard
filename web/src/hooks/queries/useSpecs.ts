import { useInfiniteQuery } from '@tanstack/react-query';
import type { SpecListItem } from '@/api/specs';
import { getSpecs } from '@/api/specs';

export const useSpecs = (spaceId: string | undefined) =>
  useInfiniteQuery<
    SpecListItem[],
    Error,
    { pages: SpecListItem[][] },
    (string | undefined)[],
    string | undefined
  >({
    queryKey: ['specs', 'db', spaceId],
    queryFn: async ({ pageParam }) => {
      const res = await getSpecs(pageParam);
      if (!res.ok || res.data === null) {
        throw new Error(res.error ?? 'Failed to fetch specs');
      }
      return res.data;
    },
    getNextPageParam: lastPage => {
      if (!lastPage || lastPage.length === 0) return undefined;
      return lastPage[lastPage.length - 1].created_at;
    },
    initialPageParam: undefined,
  });
