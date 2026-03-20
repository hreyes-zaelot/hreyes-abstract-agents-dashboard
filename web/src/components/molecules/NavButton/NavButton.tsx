'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Body } from '@/components/atoms/Typography';

export interface NavButtonProps {
  icon: ReactNode;
  label: string;
  href: string;
  isActive: boolean;
}

export const NavButton = ({ icon, label, href, isActive }: NavButtonProps) => (
  <Link
    href={href}
    data-testid={`nav-button-${label.toLowerCase()}`}
    data-active={isActive ? 'true' : undefined}
    className={`relative flex h-10 w-full items-center gap-3 rounded-lg px-3 active:opacity-80 ${
      isActive ? 'bg-neutral-700 text-white' : 'bg-transparent text-neutral-400'
    }`}
  >
    {isActive && (
      <span
        aria-hidden="true"
        className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-sm bg-primary-400"
      />
    )}
    <span
      aria-hidden="true"
      className="flex h-[14px] w-[14px] shrink-0 items-center justify-center"
    >
      {icon}
    </span>
    <Body
      as="span"
      weight={isActive ? 'semibold' : 'regular'}
      className="text-caption"
    >
      {label}
    </Body>
  </Link>
);
