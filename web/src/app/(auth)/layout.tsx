import type { ReactNode } from 'react';
import { BrandPanel } from '@/components/organisms/BrandPanel';

const AuthLayout = ({ children }: { children: ReactNode }) => (
  <div className="flex h-screen w-screen overflow-hidden">
    {/* Left column — BrandPanel, hidden on mobile */}
    <div
      className="hidden lg:flex lg:flex-shrink-0"
      style={{ width: '45.83%' }}
    >
      <BrandPanel />
    </div>

    {/* Right column — page content centered */}
    <div className="flex flex-1 items-center justify-center bg-white p-6">
      {children}
    </div>
  </div>
);

export default AuthLayout;
