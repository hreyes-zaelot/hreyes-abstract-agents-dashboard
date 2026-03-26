'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { useSpaces } from '@/hooks/queries/useSpaces';
import { useSpaceStore } from '@/store/space';

interface SpaceGuardProps {
  children: ReactNode;
}

export const SpaceGuard = ({ children }: SpaceGuardProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { activeSpace, setActiveSpace, _hydrated } = useSpaceStore();
  const { data: spaces, isPending } = useSpaces();

  useEffect(() => {
    if (!_hydrated) return;
    if (isPending) return;
    if (!spaces) return;

    if (spaces.length === 0) {
      if (pathname !== '/create-space') {
        router.replace('/create-space');
      }
      return;
    }

    // URL space resolution — ?space=<id> takes precedence over cookie value
    const spaceParam = searchParams.get('space');
    if (spaceParam) {
      const matched = spaces.find(s => s.id === spaceParam);
      if (matched) {
        if (!activeSpace || activeSpace.id !== matched.id) {
          setActiveSpace(matched);
        }
        return;
      }
      // spaceParam not found — fall through to default behavior
    }

    if (!activeSpace) {
      setActiveSpace(spaces[0]);
    }
  }, [
    spaces,
    isPending,
    activeSpace,
    pathname,
    router,
    setActiveSpace,
    _hydrated,
    searchParams,
  ]);

  if (!_hydrated) return null;

  return <>{children}</>;
};
