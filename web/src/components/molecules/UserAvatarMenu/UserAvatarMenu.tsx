'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Body } from '@/components/atoms/Typography';
import { useAuthStore } from '@/store/auth';

export type UserAvatarMenuProps = Record<string, never>;

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? '';
  const last = parts[parts.length - 1] ?? '';
  if (!first) return '';
  if (parts.length === 1) return first.charAt(0).toUpperCase();
  return `${first.charAt(0).toUpperCase()}${last.charAt(0).toUpperCase()}`;
};

export const UserAvatarMenu = (_props: UserAvatarMenuProps) => {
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
        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-neutral-700 text-caption font-bold text-white border border-neutral-600 transition-shadow duration-fast ease-out-quart hover:shadow-card"
      >
        {initials}
      </button>
      {isOpen && (
        <div
          data-testid="avatar-menu"
          className="absolute bottom-full left-0 mb-2 min-w-[200px] rounded-lg bg-neutral-900 px-2 py-2 shadow-card border border-neutral-800 transition-all duration-fast ease-out-quart origin-bottom-left animate-in fade-in zoom-in-95"
        >
          <button
            type="button"
            onClick={() => router.push('/profile')}
            className="w-full cursor-pointer rounded-md px-3 py-2 text-left text-white transition-colors duration-fast ease-out-quart hover:bg-neutral-800"
          >
            <Body as="span">Profile</Body>
          </button>
          <hr className="my-1 border-neutral-700" />
          <button
            type="button"
            onClick={handleLogout}
            className="w-full cursor-pointer rounded-md px-3 py-2 text-left text-white transition-colors duration-fast ease-out-quart hover:bg-neutral-800"
          >
            <Body as="span">Logout</Body>
          </button>
        </div>
      )}
    </div>
  );
};
