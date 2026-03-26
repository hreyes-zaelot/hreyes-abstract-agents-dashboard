'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { BrandPanel } from '@/components/organisms/BrandPanel';

const queryClient = new QueryClient();

interface AuthLayoutProps {
  children: ReactNode;
}

export const AuthLayout = ({ children }: AuthLayoutProps) => (
  <QueryClientProvider client={queryClient}>
    <div className="flex h-screen w-screen overflow-hidden">
      {/* Left column — BrandPanel, hidden below lg breakpoint */}
      <div className="hidden lg:flex lg:flex-shrink-0 lg:w-5/12">
        <BrandPanel />
      </div>

      {/* Right column — page content centered */}
      <div className="flex flex-1 items-center justify-center bg-white p-8">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  </QueryClientProvider>
);

export default AuthLayout;
