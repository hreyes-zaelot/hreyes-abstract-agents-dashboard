'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Body, Label } from '@/components/atoms/Typography';
import { useAuthStore } from '@/store/auth';

export interface UserAvatarMenuProps {
  spaceName?: string;
}

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? '';
  const last = parts[parts.length - 1] ?? '';
  if (!first) return '';
  if (parts.length === 1) return first.charAt(0).toUpperCase();
  return `${first.charAt(0).toUpperCase()}${last.charAt(0).toUpperCase()}`;
};

export const UserAvatarMenu = ({ spaceName }: UserAvatarMenuProps) => {
  const router = useRouter();
  const user = useAuthStore(state => state.user);
  const clearAuth = useAuthStore(state => state.clearAuth);
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!user) {
    return (
      <Button
        variant="ghost"
        data-testid="login-button"
        onClick={() => router.push('/login')}
      >
        Login
      </Button>
    );
  }

  const initials = getInitials(user.name);

  const handleLogout = () => {
    clearAuth();
    router.push('/login');
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        data-testid="user-avatar"
        onClick={() => setIsOpen(prev => !prev)}
        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-neutral-600 font-bold text-white"
        style={{ fontSize: 'var(--font-size-label)' }}
      >
        {initials}
      </button>
      {isOpen && (
        <div
          data-testid="avatar-menu"
          className="absolute bottom-full left-0 mb-2 min-w-[200px] rounded-lg bg-neutral-950 px-4 py-3 shadow-card"
        >
          <div className="mb-3">
            <Label className="mb-1 block text-neutral-400">Space</Label>
            {spaceName && (
              <Body weight="semibold" className="mb-2 text-white">
                {spaceName}
              </Body>
            )}
            <Button variant="ghost" onClick={() => router.push('/space')}>
              Change
            </Button>
          </div>
          <div className="mb-2 h-px w-full bg-neutral-600" />
          <button
            type="button"
            onClick={() => router.push('/profile')}
            className="w-full cursor-pointer rounded-lg px-3 py-2 text-left hover:bg-neutral-700"
          >
            <Body>Profile</Body>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full cursor-pointer rounded-lg px-3 py-2 text-left hover:bg-neutral-700"
          >
            <Body>Logout</Body>
          </button>
        </div>
      )}
    </div>
  );
};
