import { useMemo } from 'react';
import type { MergedSpecListItem } from '@/api/specs';
import { useCompletedSpecs } from './useCompletedSpecs';
import { useSpecs } from './useSpecs';
import { useSpecsFolder } from './useSpecsFolder';

export const useMergedSpecs = () => {
  const specsQuery = useSpecs();
  const specsFolderQuery = useSpecsFolder();
  const completedSpecsQuery = useCompletedSpecs();

  const { dbSpecPages, folderOnlySpecs } = useMemo(() => {
    const completedSet = new Set<string>(
      completedSpecsQuery.isError || !completedSpecsQuery.data
        ? []
        : completedSpecsQuery.data
    );

    const dbIdSet = new Set<string>(
      specsQuery.data?.pages.flat().map(s => s.id) ?? []
    );

    const dbPages: MergedSpecListItem[][] =
      specsQuery.data?.pages.map(page =>
        page.map(spec => ({
          id: spec.id,
          title: spec.title,
          pipeline_status: (completedSet.has(spec.id)
            ? 'done'
            : 'backlog') as MergedSpecListItem['pipeline_status'],
          iteration_count: spec.iteration_count,
          inner_steps_count: spec.inner_steps_count,
          cost: spec.cost,
          created_at: spec.created_at,
          owner_id: spec.owner_id,
          source: 'db' as const,
        }))
      ) ?? [];

    const folderSpecs =
      specsFolderQuery.isError || !specsFolderQuery.data
        ? []
        : specsFolderQuery.data.filter(s => !dbIdSet.has(s.id));

    type FolderWithSort = { merged: MergedSpecListItem; sort: number | null };
    const withSort: FolderWithSort[] = folderSpecs.map(spec => ({
      merged: {
        id: spec.id,
        title: spec.title,
        pipeline_status: (completedSet.has(spec.id)
          ? 'done'
          : 'backlog') as MergedSpecListItem['pipeline_status'],
        iteration_count: null,
        inner_steps_count: null,
        cost: null,
        created_at: null,
        owner_id: null,
        source: 'folder-only' as const,
      },
      sort: spec.sort,
    }));

    withSort.sort((a, b) => {
      if (a.sort === null && b.sort === null) {
        return a.merged.title.localeCompare(b.merged.title);
      }
      if (a.sort === null) return 1;
      if (b.sort === null) return -1;
      if (a.sort !== b.sort) return a.sort - b.sort;
      return a.merged.title.localeCompare(b.merged.title);
    });

    return {
      dbSpecPages: dbPages,
      folderOnlySpecs: withSort.map(x => x.merged),
    };
  }, [
    specsQuery.data,
    specsFolderQuery.data,
    specsFolderQuery.isError,
    completedSpecsQuery.data,
    completedSpecsQuery.isError,
  ]);

  return {
    dbSpecPages,
    folderOnlySpecs,
    isLoading: specsQuery.isLoading,
    isError: specsQuery.isError,
    error: specsQuery.error,
    fetchNextPage: specsQuery.fetchNextPage,
    hasNextPage: specsQuery.hasNextPage ?? false,
    isFetchingNextPage: specsQuery.isFetchingNextPage,
  };
};
