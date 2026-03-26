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
    className={`relative flex h-10 w-full items-center gap-3 rounded-lg px-3 transition-colors duration-fast ease-out-quart active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-1 ${
      isActive
        ? 'bg-neutral-700 text-white hover:bg-neutral-600'
        : 'bg-transparent text-neutral-400 hover:bg-neutral-100'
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
      className="flex h-3.5 w-3.5 shrink-0 items-center justify-center"
    >
      {icon}
    </span>
    <span className="text-caption">
      <Body as="span" weight={isActive ? 'semibold' : 'regular'}>
        {label}
      </Body>
    </span>
  </Link>
);
