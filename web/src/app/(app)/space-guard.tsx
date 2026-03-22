'use client';

import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { useSpaces } from '@/hooks/queries/useSpaces';
import { useSpaceStore } from '@/store/space';

interface SpaceGuardProps {
  children: ReactNode;
}

export function SpaceGuard({ children }: SpaceGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { activeSpace, setActiveSpace } = useSpaceStore();
  const { data: spaces, isPending } = useSpaces();

  useEffect(() => {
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
  }, [spaces, isPending, activeSpace, pathname, router, setActiveSpace]);

  return <>{children}</>;
}
