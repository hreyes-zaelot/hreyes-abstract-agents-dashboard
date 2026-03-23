import { create } from 'zustand';
import type { Space } from '@/api/spaces/types';

interface SpaceState {
  activeSpace: Space | null;
  _hydrated: boolean;
  setActiveSpace: (space: Space) => void;
  clearActiveSpace: () => void;
}

const COOKIE_ACTIVE_SPACE = 'specrun-active-space';

const getCookie = (name: string): string | null => {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find(row => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
};

const setCookie = (name: string, value: string): void => {
  // biome-ignore lint/suspicious/noDocumentCookie: required for Next.js middleware cookie sync
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; SameSite=Lax`;
};

const deleteCookie = (name: string): void => {
  // biome-ignore lint/suspicious/noDocumentCookie: required for Next.js middleware cookie sync
  document.cookie = `${name}=; path=/; max-age=0`;
};

export const useSpaceStore = create<SpaceState>(() => ({
  activeSpace: null,
  _hydrated: false,
  setActiveSpace: (space: Space) => {
    useSpaceStore.setState({ activeSpace: space });
    setCookie(COOKIE_ACTIVE_SPACE, JSON.stringify(space));
  },
  clearActiveSpace: () => {
    useSpaceStore.setState({ activeSpace: null });
    deleteCookie(COOKIE_ACTIVE_SPACE);
  },
}));

export const hydrateSpaceStore = (): void => {
  const raw = getCookie(COOKIE_ACTIVE_SPACE);
  let activeSpace: Space | null = null;
  if (raw) {
    try {
      activeSpace = JSON.parse(raw) as Space;
    } catch {
      // Ignore invalid JSON
    }
  }
  useSpaceStore.setState({ activeSpace, _hydrated: true });
};
