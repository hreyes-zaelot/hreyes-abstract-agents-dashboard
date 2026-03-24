'use client';

import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { useSpaces } from '@/hooks/queries/useSpaces';
import { useSpaceStore } from '@/store/space';

interface SpaceGuardProps {
  children: ReactNode;
}

export const SpaceGuard = ({ children }: SpaceGuardProps) => {
  const router = useRouter();
  const pathname = usePathname();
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
  ]);

  if (!_hydrated) return null;

  return <>{children}</>;
};
