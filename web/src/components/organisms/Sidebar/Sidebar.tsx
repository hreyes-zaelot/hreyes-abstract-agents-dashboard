'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Body } from '@/components/atoms/Typography';
import { NavButton } from '@/components/molecules/NavButton';
import { UserAvatarMenu } from '@/components/molecules/UserAvatarMenu';
import { SpaceSelector } from '@/components/organisms/SpaceSelector';

export type SidebarProps = Record<string, never>;

const navItems = [
  {
    label: 'Summary',
    href: '/summary',
    icon: (
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill="none"
        aria-hidden="true"
      >
        <rect x="1" y="6" width="3" height="7" fill="currentColor" rx="0.5" />
        <rect
          x="5.5"
          y="3"
          width="3"
          height="10"
          fill="currentColor"
          rx="0.5"
        />
        <rect x="10" y="1" width="3" height="12" fill="currentColor" rx="0.5" />
      </svg>
    ),
  },
  {
    label: 'Specs',
    href: '/specs',
    icon: (
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="2"
          y="1"
          width="10"
          height="12"
          rx="1"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <line
          x1="4"
          y1="4.5"
          x2="10"
          y2="4.5"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <line
          x1="4"
          y1="7"
          x2="10"
          y2="7"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <line
          x1="4"
          y1="9.5"
          x2="7.5"
          y2="9.5"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    label: 'Runs',
    href: '/runs',
    icon: (
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill="none"
        aria-hidden="true"
      >
        <polygon points="3,1 13,7 3,13" fill="currentColor" />
      </svg>
    ),
  },
  {
    label: 'Board',
    href: '/board',
    icon: (
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill="none"
        aria-hidden="true"
      >
        <rect x="1" y="1" width="5" height="5" rx="0.5" fill="currentColor" />
        <rect x="8" y="1" width="5" height="5" rx="0.5" fill="currentColor" />
        <rect x="1" y="8" width="5" height="5" rx="0.5" fill="currentColor" />
        <rect x="8" y="8" width="5" height="5" rx="0.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    label: 'Space',
    href: '/space',
    icon: (
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="7" cy="7" r="2" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M7 1v2M7 11v2M1 7h2M11 7h2M2.93 2.93l1.41 1.41M9.66 9.66l1.41 1.41M9.66 4.34l1.41-1.41M2.93 11.07l1.41-1.41"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    label: 'Settings',
    href: '/settings',
    icon: (
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="7" cy="7" r="2" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M7 1.5v1M7 11.5v1M1.5 7h1M11.5 7h1M3.05 3.05l.71.71M10.24 10.24l.71.71M10.24 3.76l-.71.71M3.76 10.24l-.71.71"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
];

const hamburgerIcon = (
  <svg
    width="20"
    height="20"
    viewBox="0 0 20 20"
    fill="none"
    aria-hidden="true"
  >
    <line
      x1="3"
      y1="5"
      x2="17"
      y2="5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <line
      x1="3"
      y1="10"
      x2="17"
      y2="10"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <line
      x1="3"
      y1="15"
      x2="17"
      y2="15"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

const SidebarContent = ({ pathname }: { pathname: string }) => (
  <>
    {/* Logo — links to /space */}
    <Link
      href="/space"
      aria-label="SpecRun"
      className="mb-6 flex items-center gap-2 rounded-lg px-1 py-1 transition-opacity duration-fast ease-out-quart hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-600"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-400">
        <span className="text-sm text-neutral-950">
          <Body as="span" weight="bold">
            SR
          </Body>
        </span>
      </div>
      <span className="text-base text-white">
        <Body as="span" weight="bold">
          SpecRun
        </Body>
      </span>
    </Link>

    {/* Navigation — flex-grow */}
    <nav className="flex flex-1 flex-col gap-1">
      {navItems.map(item => (
        <NavButton
          key={item.href}
          icon={item.icon}
          label={item.label}
          href={item.href}
          isActive={
            pathname === item.href || pathname.startsWith(`${item.href}/`)
          }
        />
      ))}
    </nav>

    {/* Bottom section — SpaceSelector + divider + UserAvatarMenu */}
    <div className="mt-auto pt-4">
      <SpaceSelector />
      <div className="my-4 h-px w-full bg-neutral-600" />
      <UserAvatarMenu />
    </div>
  </>
);

export const Sidebar = (_props: SidebarProps) => {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        data-testid="sidebar"
        className="hidden w-60 shrink-0 flex-col bg-neutral-950 p-4 lg:flex"
        style={{ minHeight: '100vh' }}
      >
        <SidebarContent pathname={pathname} />
      </aside>

      {/* Mobile hamburger button */}
      <div className="fixed left-4 top-4 z-50 lg:hidden">
        <Button
          variant="icon"
          data-testid="sidebar-hamburger"
          aria-label="Open navigation menu"
          onClick={() => setIsMobileOpen(true)}
        >
          {hamburgerIcon}
        </Button>
      </div>

      {/* Mobile slide-over */}
      {isMobileOpen && (
        <>
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setIsMobileOpen(false)}
          />
          <aside className="fixed left-0 top-0 z-50 flex h-full w-60 flex-col bg-neutral-950 p-4 transition-transform lg:hidden">
            <SidebarContent pathname={pathname} />
          </aside>
        </>
      )}
    </>
  );
};
