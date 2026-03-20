import { useInfiniteQuery } from '@tanstack/react-query';
import type { SpecListItem } from '@/api/specs';
import { getSpecs } from '@/api/specs';

export const useSpecs = () =>
  useInfiniteQuery<
    SpecListItem[],
    Error,
    { pages: SpecListItem[][] },
    string[],
    string | undefined
  >({
    queryKey: ['specs', 'db'],
    queryFn: ({ pageParam }) => getSpecs(pageParam),
    getNextPageParam: lastPage => {
      if (!lastPage || lastPage.length === 0) return undefined;
      return lastPage[lastPage.length - 1].created_at;
    },
    initialPageParam: undefined,
  });
